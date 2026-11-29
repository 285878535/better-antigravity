// Obsidian Prism Dock tabs: 'workspace' (core permanent) & 'mascot' (optional hideable).
// Zero HTML-sink writes, zero external deps, LF / no-BOM.
(function (root, factory) {
  const mods = factory();
  root.__agPrismDockModules = root.__agPrismDockModules || {};
  root.__agPrismDockModules.workspace = mods.workspace;
  root.__agPrismDockModules.mascot = mods.mascot;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismDockModules = window.__agPrismDockModules || {};
    window.__agPrismDockModules.workspace = mods.workspace;
    window.__agPrismDockModules.mascot = mods.mascot;
  }
  if (typeof module === 'object' && module.exports) module.exports = mods;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const LOC_IDX = { 'zh-CN': 0, 'zh-TW': 1, en: 2, ja: 3, ko: 4, es: 5, fr: 6, de: 7, tr: 8 };
  const DLC_ID = 'periodic-keyboard-3d';

  const I18N = {
    gTel: '遥测与状态栏|遙測與狀態列|Telemetry & Status Bar',
    gComp: '模型选择器与输入框|模型選擇器與輸入框|Model Picker & Input Box',
    gSide: '侧栏与阅读体验|側欄與閱讀體驗|Sidebar & Reading',
    gAdv: '高级交互选项|進階互動選項|Advanced Options',
    telT: '底部遥测 HUD|底部遙測 HUD|Telemetry & Context HUD',
    telD: '显示生成速率、缓存与上下文占用|顯示生成速率、快取與上下文佔用|Show speed, cache & context usage',
    qT: '底栏配额显示|底欄配額顯示|Footer Quota Display',
    qD: '单槽紧凑或 5h+周双槽显示|精簡單槽或 5h+週雙槽顯示|Tightest window or 5h + Weekly side by side',
    oAuto: '自动|自動|Auto|自動|자동|Auto|Auto|Auto|Oto',
    oOn: '开启|開啟|On|オン|켜짐|Activado|Activé|Ein|Açık',
    oOff: '关闭|關閉|Disabled|オフ|꺼짐|Desactivado|Désactivé|Aus|Kapalı',
    oComp: '紧凑|精簡|Compact|コンパクト|간략|Compacto|Compact|Kompakt|Kompakt',
    oBoth: '双槽|雙槽|Both|両方|모두|Ambas|Les deux|Beide|İkisi',
    pickT: '元素周期表选择器|元素週期表選擇器|Periodic Model Picker',
    pickD: '2D 标准周期表或 3D 机械键盘 DLC|2D 標準週期表或 3D 機械鍵盤 DLC|2D Standard table or 3D Mechanical Keyboard DLC',
    o2d: '2D 标准|2D 標準|2D Standard',
    o3d: '3D 机械键盘 [DLC]|3D 機械鍵盤 [DLC]|3D Mechanical Keyboard [DLC]',
    dlcNo: '3D 扩展包未安装|3D 擴充包未安裝|3D Keyboard DLC not installed',
    dlcYes: '3D 扩展包已安装|3D 擴充包已安裝|3D Keyboard DLC installed',
    dlcIn: '安装 3D DLC|安裝 3D DLC|Install 3D DLC',
    dlcIning: '安装中…|安裝中…|Installing…',
    dlcUn: '卸载 DLC|卸載 DLC|Uninstall DLC',
    dlcUning: '卸载中…|卸載中…|Uninstalling…',
    dlcInOk: '3D 扩展包已安装|3D 擴充包已安裝|3D Keyboard DLC installed',
    dlcUnOk: '3D 扩展包已卸载|3D 擴充包已卸載|3D Keyboard DLC uninstalled',
    dlcErr: '扩展包操作失败|擴充包操作失敗|DLC action failed',
    effT: '推理等级滑块|推理等級滑桿|Effort Slider',
    effD: '在模型菜单中调节推理等级|在模型選單中調節推理等級|Reasoning effort slider inside model menu',
    effMT: '记住推理档位|記住推理檔位|Effort Memory',
    effMD: '按模型恢复上次选过的推理档位|依模型恢復上次選過的推理档位|Restore last reasoning effort per model',
    cmpT: '输入框紧凑排版|輸入框緊湊排版|Composer Restyle',
    cmpD: '精简输入区与底部工具栏间距|精簡輸入區與底部工具列間距|Minimalist input box & clean footer spacing',
    phT: '输入框提示语风格|輸入框提示語風格|Placeholder Style',
    phD: '切换 Studio 极简或宿主原生提示|切換 Studio 極簡或宿主原生提示|Switch between Studio copy and host default',
    oStu: 'Studio|Studio|Studio',
    oHst: '原生|原生|Host|標準|호스트|Nativo|Natif|Standard|Yerleşik',
    crtT: '平滑打字光标|平滑打字游標|Smooth Caret',
    crtD: '启用输入框光标平滑位移过渡|啟用輸入框游標平滑位移過渡|Enable smooth gliding typing caret in composer',
    sbT: '侧栏紧凑排版|側邊欄緊湊排版|Sidebar Restyle',
    sbD: '应用紧凑行距与悬停高亮板|套用緊湊行距與懸停高亮板|Apply refined sidebar row height & hover plates',
    sbcT: '紧凑侧栏间距|緊湊側邊欄間距|Compact Sidebar',
    sbcD: '收紧行高至 24px 展示更多|收緊行高至 24px 顯示更多|Tighten sidebar row height from 28px to 24px',
    snfT: '紧凑侧栏收纳|緊湊側欄收納|Compact Sidebar Nav',
    snfD: '常驻新建会话并折叠次要导航|常駐新增對話並折疊次要導覽|Pin New Conversation and fold secondary nav',
    prtT: '项目分区|專案分區|Project Partitions',
    prtD: '在侧栏按自定义分区归类项目|在側欄依自訂分區歸類專案|Group projects into custom sidebar partitions',
    omnT: '文件检视与右键菜单|檔案檢視與右鍵選單|File Viewer & Context Menu',
    omnD: '链接处理、右键文件操作与预览|連結處理、右鍵檔案操作與預覽|Link handling, file actions & side-pane preview',
    lnkT: '网页链接打开方式|網頁連結開啟方式|Web Link Target',
    lnkD: '设置左键点击网页链接默认位置|設定左鍵點擊網頁連結預設位置|Default target when clicking web links',
    oIn: '内置面板|內建面板|Side Pane|右パネル|사이드 패널|Panel lateral|Panneau latéral|Seitenpanel|Yan Panel',
    oEx: '浏览器|瀏覽器|External|外部|외부|Externo|Externe|Extern|Harici',
    stdT: 'Chat 对话模式 (Beta)|Chat 對話模式 (Beta)|Chat Mode (Beta)',
    stdD: '在侧栏顶部显示 Code / Chat 切换|在側欄頂部顯示 Code / Chat 切換|Experimental Code / Chat sidebar switcher',
    scrT: '回到底部滚落动效|回到底部滾落動效|Scroll-to-Bottom Motion',
    scrD: '点击回到底部时惯性滑落或瞬移|點擊回到底部時慣性滑落或瞬移|Inertial glide on Scroll-to-Bottom or instant jump',
    oSm: '高速惯性|高速慣性|Fast Glide|高速慣性|고속 관성|Inercial|Glisse|Gleiten|Kayma',
    oInst: '原生瞬移|原生瞬移|Instant|瞬間移動|즉시 이동|Instantáneo|Instantané|Sofort|Anlık',
    ctxT: '会话右键菜单 (/btw)|會話右鍵選單 (/btw)|Quick Context Menu (/btw)',
    ctxD: '会话内右键直触 /btw 或 /compact|會話內右鍵直觸 /btw 或 /compact|Right-click in chat to launch /btw or /compact',
    gMas: '桌面像素宠物阵容|桌面像素寵物陣容|Mascot Squad',
    gMasD: '选择输入框上方的像素宠物预设|選擇輸入框上方的像素寵物預設|Choose interactive pixel mascot preset above composer',
    mCrab: '经典双宠|經典雙寵|Classic Dual|定番ペア|클래식 듀얼|Dúo clásico|Duo classique|Klassisches Duo|Klasik İkili',
    mCrabS: 'Claude 蟹 + Gemini 猫|Claude 蟹 + Gemini 貓|Crab + Cat',
    mMini: '双宠 + 三迷你蟹|雙寵 + 三迷你蟹|Dual + Minis|ペア + ミニ蟹|듀얼 + 미니 크랩|Dúo + Minis|Duo + Minis|Duo + Minis|İkili + Miniler',
    mMiniS: '经典双宠外加迷你护卫蟹|經典雙寵外加迷你護衛蟹|Classic dual with 3 mini crabs',
    mQuad: '四宠全员|四寵全員|Quad Squad|4匹全員|4마리 합동|Cuarteto|Quatuor|Quartett|Dörtlü Kadro',
    mQuadS: '蟹 · 猫 · 白龙 · 蓝鲸|蟹 · 貓 · 白龍 · 藍鯨|Crab · Cat · Dragon · Whale',
    mQMin: '四宠 + 三迷你蟹|四寵 + 三迷你蟹|Quad + Minis|4匹 + ミニ蟹|4마리 + 미니 크랩|Cuarteto + Minis|Quatuor + Minis|Quartett + Minis|Dörtlü + Miniler',
    mQMinS: '全员满编与迷你护卫蟹|全員滿編與迷你護衛蟹|All four mascots + 3 mini crabs',
    mOff: '全员休息|全員休息|All Resting (Off)|全員お休み|전원 휴식|Desactivado|Désactivé|Aus (Ruhend)|Kapalı',
    mOffS: '隐藏桌面宠物并保留标签页|隱藏桌面寵物並保留分頁|Hide mascots while keeping this dock tab',
    rLbl: '自定义阵容|自訂陣容|Custom Roster',
    rHint: '点击上方预设卡可切回预设模式|點擊上方預設卡可切回預設模式|Click any preset card above to switch back',
    spC: 'Claude 蟹|Claude 蟹|Crab', spK: 'Gemini 猫|Gemini 貓|Cat', spD: 'GPT 白龙|GPT 白龍|Dragon', spW: 'DeepSeek 蓝鲸|DeepSeek 藍鯨|Whale', spM: '+3 迷你蟹|+3 迷你蟹|+3 Minis',
    mNote: '不用桌宠时可停用并隐藏本页签|不用桌寵時可停用並隱藏此分頁|Not using pixel mascots? Disable module & hide this tab.',
    mDis: '停用桌宠并隐藏标签页|停用桌寵並隱藏分頁|Disable Mascot & Hide Tab',
    mModT: '停用并隐藏桌面宠物？|停用並隱藏桌面寵物？|Disable Mascot & Hide Tab?',
    mModD: '系统将先保存配置快照，再关闭宠物并隐藏本标签页|系統將先儲存設定快照，再關閉寵物並隱藏本分頁|Saves a config snapshot before disabling mascots and hiding this tab.',
    mChk: '同时重置桌面宠物互动记录与本地缓存|同時重設桌面寵物互動紀錄與本機快取|Also reset mascot interaction history & local cache',
    cancel: '取消|取消|Cancel|キャンセル|취소|Cancelar|Annuler|Abbrechen|İptal',
    mDisOk: '已停用桌面宠物并隐藏标签页|已停用桌面寵物並隱藏分頁|Mascot disabled & tab hidden',
    err: '操作失败|操作失敗|Action failed',
  };

  const WS_META = [
    ['telemetryModule', 'telT', 'telD', 'telemetry', false, ['telemetry', 'hud', 'speed', 'context']],
    ['telemetryQuotaMode', 'qT', 'qD', 'telemetry', false, ['quota', '5h', 'weekly', 'compact', 'both']],
    ['periodicModelPicker', 'pickT', 'pickD', 'composer', false, ['periodic', 'model picker', 'standard', 'keyboard3d', 'dlc']],
    ['effortSliderModule', 'effT', 'effD', 'composer', false, ['effort', 'reasoning', 'slider']],
    ['effortMemory', 'effMT', 'effMD', 'composer', false, ['effort memory', 'remember', 'per model']],
    ['composerRestyle', 'cmpT', 'cmpD', 'composer', false, ['composer', 'input box', 'restyle']],
    ['placeholderStyle', 'phT', 'phD', 'composer', false, ['placeholder', 'prompt', 'studio', 'host']],
    ['smoothCaret', 'crtT', 'crtD', 'composer', false, ['caret', 'cursor', 'smooth']],
    ['sidebarRestyle', 'sbT', 'sbD', 'sidebar', false, ['sidebar', 'restyle', 'compact']],
    ['sidebarCompact', 'sbcT', 'sbcD', 'sidebar', false, ['sidebar', 'compact', '24px']],
    ['sidebarNavFold', 'snfT', 'snfD', 'sidebar', false, ['nav', 'fold', 'more']],
    ['projectPartitions', 'prtT', 'prtD', 'sidebar', false, ['project', 'partitions', 'groups']],
    ['omniModule', 'omnT', 'omnD', 'sidebar', false, ['omni', 'viewer', 'context menu', 'preview']],
    ['linkTarget', 'lnkT', 'lnkD', 'sidebar', false, ['link', 'target', 'builtin', 'external']],
    ['sidebarStudio', 'stdT', 'stdD', 'sidebar', false, ['sidebar studio', 'chat mode', 'beta']],
    ['scrollBottomMotion', 'scrT', 'scrD', 'advanced', true, ['scroll', 'bottom', 'smooth', 'instant', 'advanced']],
    ['contextMenu', 'ctxT', 'ctxD', 'advanced', true, ['context menu', 'btw', 'compact', 'advanced']],
  ];

  const normLang = (raw) => {
    const s = typeof raw === 'string' ? raw.trim().toLowerCase().replace(/_/g, '-') : '';
    if (!s || s === 'auto') return 'en';
    if (/^zh-(tw|hk|mo|hant)/.test(s)) return 'zh-TW';
    if (s === 'zh' || s.startsWith('zh-') || s === 'yue' || s.startsWith('yue-')) return 'zh-CN';
    for (const loc of ['ja', 'ko', 'es', 'fr', 'de', 'tr']) if (s === loc || s.startsWith(loc + '-')) return loc;
    return 'en';
  };
  const getCfg = (ctx) => ctx?.state?.config || ctx?.state?.cfg || {};

  function tr(ctx, key) {
    if (typeof ctx?.t === 'function') {
      try { const r = ctx.t(key); if (typeof r === 'string' && r.trim() && r !== key) return r; } catch {}
    }
    const cfg = getCfg(ctx), st = ctx?.state || {}, raw = I18N[key];
    if (!raw) return key;
    const p = raw.split('|'), i = LOC_IDX[normLang(st.lang || st.locale || cfg.language || cfg.lang)] ?? 2;
    return p[i] !== undefined ? p[i] : (p[2] ?? p[0]);
  }

  function mk(ctx, tag, cls, text, attrs) {
    const n = ctx.el(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, String(v));
    return n;
  }

  const clear = (n) => { if (n) { if (typeof n.replaceChildren === 'function') n.replaceChildren(); else while (n.firstChild) n.removeChild(n.firstChild); } };
  const setHide = (el, h) => {
    if (!el) return;
    el.hidden = Boolean(h);
    if (h) { el.setAttribute('hidden', ''); el.setAttribute('data-collapsed', '1'); el.setAttribute('aria-hidden', 'true'); if (el.style) el.style.display = 'none'; }
    else { el.removeAttribute('hidden'); el.removeAttribute('data-collapsed'); el.removeAttribute('aria-hidden'); if (el.style) el.style.display = ''; }
  };

  const rAOO = (c, k, d) => (c[k] === true || c[k] === 'on') ? 'on' : (c[k] === false || c[k] === 'off') ? 'off' : c[k] === 'auto' ? 'auto' : d;
  const rOO = (c, k, d) => (c[k] === true || c[k] === 'on' || c[k] === 'true') ? 'on' : (c[k] === false || c[k] === 'off' || c[k] === 'false') ? 'off' : d;
  const rBool = (c, k, d) => (c[k] === true || c[k] === 'on' || c[k] === 'true') ? true : (c[k] === false || c[k] === 'off' || c[k] === 'false') ? false : d;
  const normPick = (v) => { const s = typeof v === 'string' ? v.trim().toLowerCase() : ''; return (v === false || s === 'false' || s === 'off') ? 'off' : (s === 'keyboard3d' || s === '3d') ? 'keyboard3d' : 'standard'; };

  function doPatch(ctx, patch) {
    try { const r = ctx?.patchConfig?.(patch); if (r?.catch) r.catch((e) => ctx.toast?.(e?.message || tr(ctx, 'err'), 'error')); }
    catch (e) { ctx?.toast?.(e?.message || tr(ctx, 'err'), 'error'); }
  }

  function rowShell(ctx, key, title, desc) {
    const row = mk(ctx, 'div', 'prism-row', null, { 'data-prism-key': key });
    const meta = mk(ctx, 'div', 'prism-row-meta'), tl = mk(ctx, 'div', 'prism-row-title-line');
    tl.appendChild(mk(ctx, 'span', 'prism-row-title', title));
    try { const d = ctx?.renderResetDot?.(key); if (d?.nodeType === 1) tl.appendChild(d); } catch {}
    meta.appendChild(tl);
    if (desc) meta.appendChild(mk(ctx, 'div', 'prism-row-desc', desc));
    const ctrl = mk(ctx, 'div', 'prism-row-ctrl');
    row.appendChild(meta); row.appendChild(ctrl);
    return { row, ctrl };
  }

  function segRow(ctx, key, tk, dk, opts, cur, onPick) {
    const title = tr(ctx, tk), { row, ctrl } = rowShell(ctx, key, title, tr(ctx, dk));
    const grp = mk(ctx, 'div', 'prism-seg', null, { role: 'group', 'aria-label': title }), btns = [];
    const sync = (val) => {
      for (const b of btns) {
        const a = b.getAttribute('data-value') === val;
        b.setAttribute('aria-pressed', a ? 'true' : 'false');
        if (a) b.setAttribute('data-active', '1'); else b.removeAttribute('data-active');
      }
    };
    for (const [val, lk] of opts) {
      const btn = mk(ctx, 'button', 'prism-seg-btn', tr(ctx, lk), { type: 'button', 'data-value': val });
      btn.addEventListener('click', (ev) => { ev?.stopPropagation?.(); sync(val); doPatch(ctx, { [key]: val }); onPick?.(val); });
      btns.push(btn); grp.appendChild(btn);
    }
    sync(cur); ctrl.appendChild(grp);
    return row;
  }

  function swRow(ctx, key, tk, dk, isOn, asOnOff, onToggle) {
    const title = tr(ctx, tk), { row, ctrl } = rowShell(ctx, key, title, tr(ctx, dk));
    let checked = Boolean(isOn);
    const btn = mk(ctx, 'button', 'prism-switch', null, { type: 'button', role: 'switch', 'aria-label': title });
    btn.appendChild(mk(ctx, 'span', 'prism-switch-thumb', null, { 'aria-hidden': 'true' }));
    const lbl = mk(ctx, 'span', 'prism-switch-label');
    btn.appendChild(lbl);
    const sync = (v) => {
      checked = Boolean(v);
      btn.setAttribute('aria-checked', checked ? 'true' : 'false');
      btn.setAttribute('data-on', checked ? '1' : '0');
      lbl.textContent = tr(ctx, checked ? 'oOn' : 'oOff');
    };
    sync(checked);
    btn.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      const n = !checked; sync(n); doPatch(ctx, { [key]: asOnOff ? (n ? 'on' : 'off') : n }); onToggle?.(n);
    });
    ctrl.appendChild(btn);
    return row;
  }

  const resolveDlc = (st) => {
    if (!st || typeof st !== 'object') return false;
    const hit = (p) => { const id = typeof p === 'string' ? p : p?.id; return id === DLC_ID || id === 'keyboard3d'; };
    const inst = Array.isArray(st.installed) ? st.installed : [], packs = Array.isArray(st.packs) ? st.packs : [];
    const pack = packs.find(hit) || inst.find(hit) || (!Array.isArray(st.packs) && st.packs ? st.packs[DLC_ID] : null);
    return Boolean(inst.some(hit) || pack?.installed);
  };

  function renderSlots(root, ctx, tabId) {
    const slots = ctx?.slots; if (!slots) return;
    const raw = typeof slots.get === 'function' ? ([].concat(slots.get(tabId) || []))
      : Array.isArray(slots) ? slots.filter((s) => s && (s.tab === tabId || s.tabId === tabId))
      : typeof slots === 'object' ? ([].concat(slots[tabId] || [])) : [];
    const list = raw.slice().sort((a, b) => (Number(a?.order) || 100) - (Number(b?.order) || 100));
    for (let i = 0; i < list.length; i++) {
      const ent = list[i]; if (!ent) continue;
      const sid = String(ent.id || `${tabId}-${i}`);
      const host = (ent.section && root.querySelector?.(`[data-dock-section="${ent.section}"]`)) || root;
      if (host.querySelector?.(`[data-dock-slot-id="${sid}"]`)) continue;
      const wrap = mk(ctx, 'div', 'dock-slot prism-slot', null, { 'data-dock-slot-id': sid, 'data-dock-slot-section': ent.section || '' });
      let out = null;
      try { out = typeof ent === 'function' ? ent(wrap, ctx) : typeof ent.render === 'function' ? ent.render(wrap, ctx) : (ent.nodeType === 1 ? ent : ent.element); } catch {}
      if (out?.nodeType === 1 && out !== wrap) wrap.appendChild(out);
      if (wrap.children?.length || wrap.textContent?.trim()) host.appendChild(wrap);
    }
  }

  let cachedDlc = null, pendingDlc = null;

  function renderWorkspace(container, ctx) {
    if (!container) return;
    clear(container);
    const cfg = getCfg(ctx), root = mk(ctx, 'div', 'prism-tab-body', null, { 'data-prism-tab': 'workspace' });
    const gen = (container.__prismWsGen = (container.__prismWsGen || 0) + 1);

    const gTel = mk(ctx, 'section', 'prism-card prism-card-featured', null, { 'data-prism-group': 'telemetry', 'data-dock-section': 'telemetry' });
    gTel.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gTel')));
    const telVal = rAOO(cfg, 'telemetryModule', 'auto');
    const qRow = segRow(ctx, 'telemetryQuotaMode', 'qT', 'qD', [['compact', 'oComp'], ['both', 'oBoth']], cfg.telemetryQuotaMode === 'both' ? 'both' : 'compact');
    setHide(qRow, telVal === 'off');
    gTel.appendChild(segRow(ctx, 'telemetryModule', 'telT', 'telD', [['auto', 'oAuto'], ['on', 'oOn'], ['off', 'oOff']], telVal, (n) => setHide(qRow, n === 'off')));
    gTel.appendChild(qRow); root.appendChild(gTel);

    const gComp = mk(ctx, 'section', 'prism-card', null, { 'data-prism-group': 'composer', 'data-dock-section': 'composer' });
    gComp.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gComp')));
    const pickerHost = mk(ctx, 'div', 'prism-picker-block'), showDlc = rBool(cfg, 'showDownloadableContent', true);
    const drawPicker = (dlcSt) => {
      clear(pickerHost);
      const installed = resolveDlc(dlcSt), opts = [['standard', 'o2d'], ['off', 'oOff']];
      if (installed || showDlc) opts.push(['keyboard3d', 'o3d']);
      pickerHost.appendChild(segRow(ctx, 'periodicModelPicker', 'pickT', 'pickD', opts, normPick(getCfg(ctx).periodicModelPicker)));
      if (installed || showDlc) {
        const bar = mk(ctx, 'div', 'prism-dlc-bar', null, { 'data-prism-dlc': DLC_ID });
        bar.appendChild(mk(ctx, 'span', 'prism-dlc-status', tr(ctx, installed ? 'dlcYes' : 'dlcNo')));
        const btn = mk(ctx, 'button', installed ? 'prism-btn-ghost' : 'prism-btn-accent', tr(ctx, installed ? 'dlcUn' : 'dlcIn'), {
          type: 'button', 'data-prism-action': installed ? 'dlc-uninstall' : 'dlc-install',
        });
        btn.addEventListener('click', async (ev) => {
          ev?.stopPropagation?.();
          if (typeof ctx?.callDock !== 'function') return;
          btn.disabled = true; btn.textContent = tr(ctx, installed ? 'dlcUning' : 'dlcIning');
          try {
            const res = await ctx.callDock(installed ? 'dlc-uninstall' : 'dlc-install', { packId: DLC_ID });
            if (res?.ok) {
              if (installed && normPick(getCfg(ctx).periodicModelPicker) === 'keyboard3d') doPatch(ctx, { periodicModelPicker: 'standard' });
              try { const f = await ctx.callDock('dlc-state', { showDownloadableContent: showDlc }); if (f && f.ok !== false) cachedDlc = f; } catch {}
              ctx.toast?.(tr(ctx, installed ? 'dlcUnOk' : 'dlcInOk'), 'info');
              if (typeof ctx.refresh === 'function') await ctx.refresh();
              else if (container.__prismWsGen === gen) drawPicker(cachedDlc);
            } else { btn.disabled = false; btn.textContent = tr(ctx, installed ? 'dlcUn' : 'dlcIn'); ctx.toast?.(res?.error || tr(ctx, 'dlcErr'), 'error'); }
          } catch (e) { btn.disabled = false; btn.textContent = tr(ctx, installed ? 'dlcUn' : 'dlcIn'); ctx.toast?.(e?.message || tr(ctx, 'dlcErr'), 'error'); }
        });
        bar.appendChild(btn); pickerHost.appendChild(bar);
      }
    };
    if (ctx?.state?.dlcState) cachedDlc = ctx.state.dlcState;
    drawPicker(ctx?.state?.dlcState || cachedDlc);
    if (!ctx?.state?.dlcState && typeof ctx?.callDock === 'function') {
      if (!pendingDlc) pendingDlc = Promise.resolve(ctx.callDock('dlc-state', { showDownloadableContent: showDlc })).then((r) => (r && r.ok !== false ? (cachedDlc = r) : cachedDlc)).catch(() => null).finally(() => { pendingDlc = null; });
      pendingDlc.then((r) => { if (r && container.__prismWsGen === gen) drawPicker(r); });
    }
    gComp.appendChild(pickerHost);

    const effVal = rAOO(cfg, 'effortSliderModule', 'auto');
    const effMemRow = swRow(ctx, 'effortMemory', 'effMT', 'effMD', rOO(cfg, 'effortMemory', 'on') === 'on', true);
    setHide(effMemRow, effVal === 'off');
    for (const r of [
      segRow(ctx, 'effortSliderModule', 'effT', 'effD', [['auto', 'oAuto'], ['on', 'oOn'], ['off', 'oOff']], effVal, (n) => setHide(effMemRow, n === 'off')),
      effMemRow,
      swRow(ctx, 'composerRestyle', 'cmpT', 'cmpD', rBool(cfg, 'composerRestyle', true), false),
      segRow(ctx, 'placeholderStyle', 'phT', 'phD', [['studio', 'oStu'], ['host', 'oHst']], cfg.placeholderStyle === 'host' ? 'host' : 'studio'),
      swRow(ctx, 'smoothCaret', 'crtT', 'crtD', rBool(cfg, 'smoothCaret', true), false),
    ]) gComp.appendChild(r);
    root.appendChild(gComp);

    const gSide = mk(ctx, 'section', 'prism-card', null, { 'data-prism-group': 'sidebar', 'data-dock-section': 'sidebar' });
    gSide.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gSide')));
    const sbOn = rBool(cfg, 'sidebarRestyle', true), omniOn = rOO(cfg, 'omniModule', 'on') === 'on';
    const sbCompRow = swRow(ctx, 'sidebarCompact', 'sbcT', 'sbcD', rBool(cfg, 'sidebarCompact', false), false);
    const lnkRow = segRow(ctx, 'linkTarget', 'lnkT', 'lnkD', [['builtin', 'oIn'], ['external', 'oEx']], cfg.linkTarget === 'external' ? 'external' : 'builtin');
    setHide(sbCompRow, !sbOn); setHide(lnkRow, !omniOn);
    for (const r of [
      swRow(ctx, 'sidebarRestyle', 'sbT', 'sbD', sbOn, false, (n) => setHide(sbCompRow, !n)),
      sbCompRow,
      swRow(ctx, 'sidebarNavFold', 'snfT', 'snfD', rOO(cfg, 'sidebarNavFold', 'off') === 'on', true),
      swRow(ctx, 'projectPartitions', 'prtT', 'prtD', rOO(cfg, 'projectPartitions', 'off') === 'on', true),
      swRow(ctx, 'omniModule', 'omnT', 'omnD', omniOn, true, (n) => setHide(lnkRow, !n)),
      lnkRow,
      swRow(ctx, 'sidebarStudio', 'stdT', 'stdD', rOO(cfg, 'sidebarStudio', 'off') === 'on', true),
    ]) gSide.appendChild(r);
    root.appendChild(gSide);

    const fold = mk(ctx, 'details', 'prism-fold', null, { 'data-prism-group': 'advanced', 'data-dock-section': 'advanced' });
    const hl = String(ctx?.state?.highlightSection || '');
    if (hl === 'advanced' || hl === 'scrollBottomMotion' || hl === 'contextMenu') { fold.open = true; fold.setAttribute('open', ''); }
    fold.appendChild(mk(ctx, 'summary', 'prism-fold-summary', tr(ctx, 'gAdv')));
    const fBody = mk(ctx, 'div', 'prism-fold-body');
    fBody.appendChild(segRow(ctx, 'scrollBottomMotion', 'scrT', 'scrD', [['smooth', 'oSm'], ['instant', 'oInst']], cfg.scrollBottomMotion === 'instant' ? 'instant' : 'smooth'));
    fBody.appendChild(swRow(ctx, 'contextMenu', 'ctxT', 'ctxD', rBool(cfg, 'contextMenu', true), false));
    fold.appendChild(fBody); root.appendChild(fold);

    renderSlots(root, ctx, 'workspace');
    container.appendChild(root);
  }

  function makeGeoBadge(ctx, id) {
    const b = mk(ctx, 'div', `prism-mascot-badge prism-mascot-badge-${id}`, null, { 'aria-hidden': 'true' });
    if (b.style) Object.assign(b.style, { display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 8px', borderRadius: '8px' });
    const cols = id === 'off' ? ['#64748b'] : (id === 'quad' || id === 'quad-minis') ? ['#d97757', '#947fd6', '#d7dfef', '#4e6fff'] : ['#d97757', '#947fd6'];
    for (const hex of cols) {
      const p = mk(ctx, 'span', 'prism-geo-pip');
      if (p.style) Object.assign(p.style, { display: 'inline-block', width: id === 'off' ? '12px' : '9px', height: id === 'off' ? '4px' : '9px', borderRadius: id === 'off' ? '999px' : '2px', background: hex });
      b.appendChild(p);
    }
    if (id === 'minis' || id === 'quad-minis') {
      for (let i = 0; i < 3; i++) {
        const m = mk(ctx, 'span', 'prism-geo-mini');
        if (m.style) Object.assign(m.style, { display: 'inline-block', width: '5px', height: '5px', borderRadius: '999px', background: '#fb923c' });
        b.appendChild(m);
      }
    }
    return b;
  }

  function parseRoster(raw) {
    const m = typeof raw === 'string' && raw.startsWith('r:') ? /^r:(?:([ckdw][0-4](?:,[ckdw][0-4])*)?(\+m)?)$/.exec(raw) : null;
    if (!m) return null;
    const map = { c: ['spC', '#d97757'], k: ['spK', '#947fd6'], d: ['spD', '#d7dfef'], w: ['spW', '#4e6fff'] }, tokens = [];
    if (m[1]) for (const p of m[1].split(',')) if (Number(p.slice(1)) > 0 && map[p[0]]) tokens.push({ k: map[p[0]][0], c: map[p[0]][1] });
    return { raw, tokens, minis: Boolean(m[2]) };
  }

  function renderMascot(container, ctx) {
    if (!container) return;
    clear(container);
    const cfg = getCfg(ctx), rawM = cfg.mascot === 'dual' ? 'crab' : (typeof cfg.mascot === 'string' && cfg.mascot ? cfg.mascot : 'crab');
    const roster = parseRoster(rawM), root = mk(ctx, 'div', 'prism-tab-body', null, { 'data-prism-tab': 'mascot' });

    const gSquad = mk(ctx, 'section', 'prism-card', null, { 'data-prism-group': 'mascot-squad' });
    const hdr = mk(ctx, 'div', 'prism-row-title-line');
    hdr.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gMas')));
    try { const d = ctx?.renderResetDot?.('mascot'); if (d?.nodeType === 1) hdr.appendChild(d); } catch {}
    gSquad.appendChild(hdr); gSquad.appendChild(mk(ctx, 'div', 'prism-row-desc', tr(ctx, 'gMasD')));

    const rosterBox = mk(ctx, 'div', 'prism-roster-badge', null, { 'data-prism-custom-roster': roster ? rawM : '' });
    if (roster) {
      rosterBox.appendChild(mk(ctx, 'span', 'prism-roster-code', `${tr(ctx, 'rLbl')}: ${rawM}`));
      const chips = mk(ctx, 'div', 'prism-roster-chips');
      for (const tk of roster.tokens) {
        const ch = mk(ctx, 'span', 'prism-roster-chip', tr(ctx, tk.k));
        if (ch.style) ch.style.borderColor = tk.c;
        chips.appendChild(ch);
      }
      if (roster.minis) chips.appendChild(mk(ctx, 'span', 'prism-roster-chip', tr(ctx, 'spM')));
      rosterBox.appendChild(chips); rosterBox.appendChild(mk(ctx, 'div', 'prism-row-desc', tr(ctx, 'rHint')));
      gSquad.appendChild(rosterBox);
    }

    const presets = [['crab', 'mCrab', 'mCrabS'], ['minis', 'mMini', 'mMiniS'], ['quad', 'mQuad', 'mQuadS'], ['quad-minis', 'mQMin', 'mQMinS'], ['off', 'mOff', 'mOffS']];
    const grid = mk(ctx, 'div', 'mascot-grid', null, { role: 'radiogroup', 'aria-label': tr(ctx, 'gMas') }), cards = [];
    const sync = (id) => {
      for (const c of cards) {
        const act = c.getAttribute('data-mascot-preset') === id;
        c.setAttribute('aria-checked', act ? 'true' : 'false');
        if (act) c.setAttribute('data-active', '1'); else c.removeAttribute('data-active');
      }
    };
    for (const [id, tk, sk] of presets) {
      const card = mk(ctx, 'button', 'prism-mascot-card', null, { type: 'button', role: 'radio', 'data-mascot-preset': id });
      card.appendChild(makeGeoBadge(ctx, id)); card.appendChild(mk(ctx, 'span', 'prism-mascot-title', tr(ctx, tk))); card.appendChild(mk(ctx, 'span', 'prism-mascot-sub', tr(ctx, sk)));
      card.addEventListener('click', (ev) => { ev?.stopPropagation?.(); sync(id); setHide(rosterBox, true); doPatch(ctx, { mascot: id }); });
      cards.push(card); grid.appendChild(card);
    }
    sync(roster ? '' : rawM);
    gSquad.appendChild(grid); root.appendChild(gSquad);

    const footer = mk(ctx, 'footer', 'prism-quiet-strip', null, { 'data-prism-group': 'mascot-footer' });
    footer.appendChild(mk(ctx, 'p', 'prism-quiet-note', tr(ctx, 'mNote')));
    const disBtn = mk(ctx, 'button', 'prism-btn-danger-ghost', tr(ctx, 'mDis'), { type: 'button', 'data-prism-action': 'disable-mascot' });
    disBtn.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      if (typeof ctx?.openModal !== 'function') return;
      const body = mk(ctx, 'div', 'dock-modal-body prism-modal-body');
      body.appendChild(mk(ctx, 'p', 'prism-modal-desc', tr(ctx, 'mModD')));
      const chkLbl = mk(ctx, 'label', 'prism-modal-check'), chk = mk(ctx, 'input', 'prism-modal-checkbox', null, { type: 'checkbox' });
      chkLbl.appendChild(chk); chkLbl.appendChild(mk(ctx, 'span', null, tr(ctx, 'mChk'))); body.appendChild(chkLbl);
      ctx.openModal({
        title: tr(ctx, 'mModT'), content: body, confirmText: tr(ctx, 'mDis'), cancelText: tr(ctx, 'cancel'), danger: true,
        onConfirm: async () => {
          if (typeof ctx.callDock !== 'function') return;
          try {
            const res = await ctx.callDock('module-disable', { moduleId: 'mascot', clearCache: Boolean(chk.checked) });
            if (res?.ok) { ctx.toast?.(tr(ctx, 'mDisOk'), 'info'); await ctx.refresh?.(res.config ? { config: res.config } : undefined); }
            else ctx.toast?.(res?.error || tr(ctx, 'err'), 'error');
          } catch (e) { ctx.toast?.(e?.message || tr(ctx, 'err'), 'error'); }
        },
      });
    });
    footer.appendChild(disBtn); root.appendChild(footer);
    renderSlots(root, ctx, 'mascot');
    container.appendChild(root);
  }

  function getWorkspaceSearchItems(ctx) {
    const cfg = getCfg(ctx);
    const offMap = {
      telemetryQuotaMode: rAOO(cfg, 'telemetryModule', 'auto') === 'off',
      effortMemory: rAOO(cfg, 'effortSliderModule', 'auto') === 'off',
      sidebarCompact: !rBool(cfg, 'sidebarRestyle', true),
      linkTarget: rOO(cfg, 'omniModule', 'on') === 'off',
    };
    return WS_META.map(([key, tk, dk, group, folded, kw]) => ({
      id: `workspace:${key}`, tab: 'workspace', key, group, section: group,
      title: tr(ctx, tk), label: tr(ctx, tk), description: tr(ctx, dk),
      folded, disabled: Boolean(offMap[key]), selector: `[data-prism-key="${key}"]`, keywords: [...kw, key],
    }));
  }

  function getMascotSearchItems(ctx) {
    return [
      ['crab', 'mCrab', 'mCrabS', ['crab', 'cat', 'dual']],
      ['minis', 'mMini', 'mMiniS', ['minis', 'mini crabs']],
      ['quad', 'mQuad', 'mQuadS', ['quad', 'dragon', 'whale']],
      ['quad-minis', 'mQMin', 'mQMinS', ['quad-minis', 'full squad']],
      ['off', 'mOff', 'mOffS', ['off', 'resting', 'disable']],
    ].map(([id, tk, sk, kw]) => ({
      id: `mascot:${id}`, tab: 'mascot', key: 'mascot', value: id, group: 'mascot-squad', section: 'mascot-squad',
      title: tr(ctx, tk), label: tr(ctx, tk), description: tr(ctx, sk),
      folded: false, disabled: false, selector: `[data-mascot-preset="${id}"]`, keywords: [...kw, 'mascot', id],
    })).concat([{
      id: 'mascot:disable-tab', tab: 'mascot', key: 'hiddenDockTabs', group: 'mascot-footer', section: 'mascot-footer',
      title: tr(ctx, 'mDis'), label: tr(ctx, 'mDis'), description: tr(ctx, 'mNote'),
      folded: false, disabled: false, selector: '[data-prism-action="disable-mascot"]', keywords: ['disable', 'hide tab', 'clear cache', 'mascot'],
    }]);
  }

  return {
    workspace: { render: renderWorkspace, getSearchItems: getWorkspaceSearchItems },
    mascot: { render: renderMascot, getSearchItems: getMascotSearchItems },
  };
});
