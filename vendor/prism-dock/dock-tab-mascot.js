// Obsidian Prism Dock tab: 'mascot' (optional hideable pixel mascot squad + on-demand Star Tavern stage).
// Zero HTML-sink writes, zero external deps, 9-locale parity, LF / no-BOM.
(function (root, factory) {
  const mod = factory();
  root.__agPrismDockModules = root.__agPrismDockModules || {};
  root.__agPrismDockModules.mascot = mod;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismDockModules = window.__agPrismDockModules || {};
    window.__agPrismDockModules.mascot = mod;
  }
  if (typeof module === 'object' && module && module.exports) module.exports = mod;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const LOC_IDX = { 'zh-CN': 0, 'zh-TW': 1, en: 2, ja: 3, ko: 4, es: 5, fr: 6, de: 7, tr: 8 };
  const BD = 'var(--hairline-strong,rgba(148,163,184,.26))';
  const PRESET_SPECS = {
    off: { c: 0, k: 0, d: 0, w: 0, minis: false },
    crab: { c: 1, k: 1, d: 0, w: 0, minis: false },
    dual: { c: 1, k: 1, d: 0, w: 0, minis: false },
    minis: { c: 1, k: 1, d: 0, w: 0, minis: true },
    quad: { c: 1, k: 1, d: 1, w: 1, minis: false },
    'quad-minis': { c: 1, k: 1, d: 1, w: 1, minis: true },
  };
  const SLOTS = [
    { key: 'c', lk: 'masRoleCrab', hex: '#d97757', rayA: '249,115,22' },
    { key: 'k', lk: 'masRoleCat', hex: '#947fd6', rayA: '139,92,246' },
    { key: 'd', lk: 'masRoleDragon', hex: '#d7dfef', rayA: '226,232,240' },
    { key: 'w', lk: 'masRoleWhale', hex: '#4e6fff', rayA: '59,130,246' },
    { key: 'm', lk: 'masRoleMinis', hex: '#fb923c', rayA: '251,146,60' },
  ];

  // dock-i18n 增量 9 语词条（标准键优先消费 ctx.t()）
  const I18N = {
    gMasD: '选择输入框上方的像素宠物预设|選擇輸入框上方的像素寵物預設|Pixel mascot preset above composer|入力欄上部のマスコット|입력창 위 마스코트|Preajuste de mascotas|Formation de mascottes|Maskottchen wählen|Maskot kadrosu',
    mCrabS: '火蟹 + 暗影猫|火蟹 + 暗影貓|Ember Crab + Shadow Cat|炎ガニ + シャドウ猫|화염 크랩 + 그림자 캣|Cangrejo + Gato|Crabe + Chat|Feuerkrabbe + Katze|Ateş Yengeci + Kedi',
    mMiniS: '双宠 + 三迷你蟹|雙寵 + 三迷你蟹|Dual + 3 mini crabs|定番 + ミニ蟹×3|듀얼 + 미니 크랩 3|Dúo + 3 minis|Duo + 3 minis|Duo + 3 Minis|İkili + 3 mini',
    mQuadS: '火蟹·暗影猫·星尘龙·深海鲸|火蟹·暗影貓·星塵龍·深海鯨|Crab · Cat · Dragon · Whale|カニ・猫・龍・クジラ|크랩·캣·드래곤·고래|Las 4 mascotas|Les 4 mascottes|Alle vier|4 maskot',
    mQMinS: '全员满编热闹登场|全員滿編熱鬧登場|All four + 3 mini crabs|全員 + ミニ蟹×3|전원 + 미니 크랩 3|Todos + 3 minis|Tous + 3 minis|Alle + 3 Minis|Tümü + 3 mini',
    mOffS: '隐藏桌宠但保留页签|隱藏桌寵但保留分頁|Hide mascots, keep tab|非表示（タブ維持）|숨김 (탭 유지)|Ocultar y mantener|Masquer, garder onglet|Ausblenden, Tab behalten|Gizle, sekmeyi koru',
    masTavernLineup: '当前出战|目前出戰|Active Lineup|出撃メンバー|출전 멤버|Alineación|Équipe active|Aktives Team|Aktif Kadro',
    rHint: '点预设卡切回标准阵容，或在星辰酒馆微调|點預設卡切回標準陣容，或在星辰酒館微調|Pick a preset or fine-tune in Star Tavern|プリセットまたは酒場で調整|프리셋 또는 선술집에서 조정|Preajuste o Taberna Estelar|Préréglage ou Taverne|Voreinstellung oder Taverne|Ön ayar veya Taverna',
    masRoleCrab: '火蟹|火蟹|Ember Crab|炎ガニ|화염 크랩|Cangrejo|Crabe ardent|Feuerkrabbe|Ateş Yengeci',
    masRoleCat: '暗影猫|暗影貓|Shadow Cat|シャドウ猫|그림자 캣|Gato sombra|Chat d\'ombre|Schattenkatze|Gölge Kedi',
    masRoleDragon: '星尘龙|星塵龍|Stardust Dragon|星屑ドラゴン|별빛 드래곤|Dragón estelar|Dragon stellaire|Sternendrache|Yıldız Ejderi',
    masRoleWhale: '深海鲸|深海鯨|Abyssal Whale|深海クジラ|심해 고래|Ballena abisal|Baleine abyssale|Tiefseewal|Derin Balina',
    masRoleMinis: '迷你蟹 ×3|迷你蟹 ×3|Mini Crabs ×3|ミニ蟹 ×3|미니 크랩 ×3|Mini cangrejos ×3|Mini crabes ×3|Mini-Krabben ×3|Mini Yengeç ×3',
    masTavernTitle: '星辰像素酒馆|星辰像素酒館|Star Tavern|星のピクセル酒場|별빛 픽셀 선술집|Taberna Estelar|Taverne Stellaire|Sternen-Taverne|Yıldız Tavernası',
    masTavernEnable: '启用星辰酒馆|啟用星辰酒館|Enable Star Tavern|星の酒場を有効化|별빛 선술집 활성화|Activar Taberna|Activer Taverne|Sternen-Taverne ein|Tavernayı Aç',
    masTavernDesc: '按需加载 2.5D 像素舞台选角；关闭时零画布零开销|按需載入 2.5D 像素舞台選角；關閉時零畫布零開銷|Load 2.5D stage on demand; zero canvas cost when off|2.5D 舞台をオンデマンド読込。オフ時負荷ゼロ|2.5D 무대 필요 시 로드. 끄면 리소스 0|Escenario 2.5D bajo demanda; gasto cero apagado|Scène 2.5D à la demande ; coût nul éteint|2.5D-Bühne bei Bedarf; null Last wenn aus|2.5B sahne isteğe bağlı; kapalıyken sıfır yük',
    masTavernOpen: '打开酒馆舞台|開啟酒館舞台|Open Tavern Stage|酒場舞台を開く|선술집 무대 열기|Abrir escenario|Ouvrir la scène|Bühne öffnen|Sahneyi Aç',
    masTavernOpening: '点亮舞台中…|點亮舞台中…|Lighting stage...|舞台を準備中…|무대 여는 중…|Abriendo...|Ouverture...|Wird geladen...|Açılıyor...',
    masTavernHint: '点击角色或名牌切换聚光灯，移动指针体验 2.5D 视差|點擊角色或名牌切換聚光燈，移動指標體驗 2.5D 視差|Click mascots or badges for spotlights; move pointer for parallax|キャラ・名札で点灯切替、移動で視差|캐릭터·배지로 조명 전환, 이동 시차|Pulsa para focos; mueve para paralaje|Cliquez pour projecteurs ; bougez curseur|Klicke für Spots; Zeiger für Parallaxe|Spotlar için tıklayın; imleçle paralaks',
    masTavernOn: '出战|出戰|On Stage|出演中|출전|En escena|En scène|Aktiv|Sahnede',
    masTavernOff: '休息|休息|Resting|お休み|휴식|Reposo|Repos|Ruhend|Dinlenmede',
    masTavernClose: '完成并收起|完成並收起|Done|閉じる|완료|Listo|Terminer|Fertig|Tamam',
    masTavern2dNote: '已切换轻量 2D 像素舞台|已切換輕量 2D 像素舞台|Lightweight 2D stage active|軽量 2D 舞台で表示中|경량 2D 무대 표시 중|Modo 2D ligero activo|Scène 2D légère active|Leichte 2D-Bühne aktiv|Hafif 2B sahne etkin',
    mNote: '不用桌宠时可停用并隐藏此页签|不用桌寵時可停用並隱藏此分頁|Disable & hide this tab anytime.|不要時は無効化して非表示可|미사용 시 끄고 숨길 수 있음|Desactiva y oculta esta pestaña|Désactivez et masquez cet onglet|Tab jederzeit ausblenden|Sekmeyi kapatıp gizleyin',
    err: '操作失败|操作失敗|Action failed|操作失敗|작업 실패|Error|Échec|Fehler|İşlem başarısız',
  };
  const FB = {
    masGrpRoster: 'Mascot Roster', masCrab: 'Classic Dual', masMinis: 'Dual + Minis', masQuad: 'Quad Squad',
    masQuadMinis: 'Quad + Minis', masOff: 'All Resting (Off)', masDisableTitle: 'Disable Mascot Module',
    masDisableDesc: 'Saves snapshot before hiding tab.', masDisableBtn: 'Disable Mascot',
    masDisableClearCache: 'Also clear mascot cache', confirmCancel: 'Cancel', masDisableOk: 'Mascot disabled and hidden',
  };

  let tavernOn = false, activeCleanup = null;

  const getCfg = (c) => c?.state?.config || c?.state?.cfg || {};
  const getWin = (c) => c?.win || (typeof window !== 'undefined' ? window : null);
  const getDoc = (c) => c?.doc || getWin(c)?.document || (typeof document !== 'undefined' ? document : null);
  const getKit = (c) => c?.uiKit || (typeof globalThis !== 'undefined' ? globalThis.__agPrismDockUiKit : null) || getWin(c)?.__agPrismDockUiKit || null;
  const PANEL_KEY = ['__agStar', 'Tavern', 'Panel'].join('');
  const getPanel = (c) => { const w = getWin(c), g = typeof globalThis !== 'undefined' ? globalThis : null; const p = w?.[PANEL_KEY] || g?.[PANEL_KEY]; return typeof p?.openStage === 'function' ? p : null; };
  const getEngine = (c) => { const w = getWin(c), g = typeof globalThis !== 'undefined' ? globalThis : null; const e = w?.__agStarTavernStage || g?.__agStarTavernStage; return typeof e?.createStage === 'function' ? e : null; };
  const css = (e, o) => { if (e?.style) Object.assign(e.style, o); return e; };
  const clr = (n) => { if (!n) return; if (n.replaceChildren) n.replaceChildren(); else while (n.firstChild) n.removeChild(n.firstChild); };
  const normRaw = (v) => (v === false ? 'off' : v === 'dual' ? 'crab' : (typeof v === 'string' && v ? v : 'crab'));
  const isStdId = (v) => ['crab', 'minis', 'quad', 'quad-minis', 'off'].includes(normRaw(v));

  function normLang(raw) {
    const s = typeof raw === 'string' ? raw.trim().toLowerCase().replace(/_/g, '-') : '';
    if (!s || s === 'auto') return 'en';
    if (/^zh-(tw|hk|mo|hant)/.test(s)) return 'zh-TW';
    if (s === 'zh' || s.startsWith('zh-') || s === 'yue' || s.startsWith('yue-')) return 'zh-CN';
    for (const l of ['ja', 'ko', 'es', 'fr', 'de', 'tr']) if (s === l || s.startsWith(l + '-')) return l;
    return 'en';
  }

  function tr(ctx, key) {
    if (typeof ctx?.t === 'function') { try { const r = ctx.t(key); if (typeof r === 'string' && r.trim() && r !== key) return r; } catch {} }
    const raw = I18N[key];
    if (raw) {
      const c = getCfg(ctx), st = ctx?.state || {}, p = raw.split('|');
      return p[LOC_IDX[normLang(ctx?.lang || st.lang || st.locale || c.language || c.lang)] ?? 2] ?? p[2];
    }
    return FB[key] || key;
  }

  function mk(ctx, tag, cls, text, attrs) {
    const n = typeof ctx?.el === 'function' ? ctx.el(tag) : getDoc(ctx).createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, String(v));
    return n;
  }

  function parseSpec(raw) {
    const k = normRaw(raw);
    if (Object.prototype.hasOwnProperty.call(PRESET_SPECS, k)) return { ...PRESET_SPECS[k] };
    const m = /^r:(?:([ckdw][0-4](?:,[ckdw][0-4])*)?(\+m)?)$/.exec(k);
    if (!m) return { c: 1, k: 1, d: 0, w: 0, minis: false };
    const o = { c: 0, k: 0, d: 0, w: 0, minis: Boolean(m[2]) };
    if (m[1]) for (const t of m[1].split(',')) if ('ckdw'.includes(t[0]) && Number(t.slice(1)) > 0) o[t[0]] = 1;
    return o;
  }

  function encodeSpec(s = {}) {
    const c = s.c > 0 ? 1 : 0, k = s.k > 0 ? 1 : 0, d = s.d > 0 ? 1 : 0, w = s.w > 0 ? 1 : 0, m = Boolean(s.minis);
    if (!c && !k && !d && !w && !m) return 'off';
    if (c && k && !d && !w) return m ? 'minis' : 'crab';
    if (c && k && d && w) return m ? 'quad-minis' : 'quad';
    const p = [];
    if (c) p.push('c1');
    if (k) p.push('k1');
    if (d) p.push('d1');
    if (w) p.push('w1');
    return 'r:' + p.join(',') + (m ? '+m' : '');
  }

  function applyMascot(ctx, nextVal, opts = {}) {
    try {
      if (typeof ctx?.patchConfig === 'function') {
        const r = ctx.patchConfig({ mascot: nextVal }, opts);
        if (r?.catch) r.catch((e) => ctx.toast?.(e?.message || tr(ctx, 'err'), 'error'));
        return;
      }
      const st = ctx?.store || (typeof globalThis !== 'undefined' ? globalThis.__agPrismDockStore : null);
      st?.setConfigKey?.('mascot', nextVal, ctx);
    } catch (e) { ctx?.toast?.(e?.message || tr(ctx, 'err'), 'error'); }
  }

  function disposeStage(closeModalToo = false) {
    const fn = activeCleanup; activeCleanup = null;
    if (typeof fn === 'function') try { fn(closeModalToo); } catch {}
  }

  function isDockClosedOrHidden(root, ctx) {
    if (!root || root.isConnected === false) return true;
    if (ctx?.state?.open === false) return true;
    const dockEl = typeof root.closest === 'function' ? root.closest('.prism-dock') : null;
    if (dockEl) {
      if (dockEl.hidden === true) return true;
      if (dockEl.classList?.contains?.('is-closed') || dockEl.classList?.contains?.('is-closing')) return true;
      const srHost = dockEl.getRootNode?.()?.host || null;
      if (srHost && (srHost.isConnected === false || srHost.getAttribute?.('data-dock-open') === '0')) return true;
    }
    const hostEl = ctx?.hostEl || (typeof root.closest === 'function' ? root.closest('[data-dock-open]') : null);
    if (hostEl) {
      if (hostEl.isConnected === false || hostEl.hidden === true) return true;
      if (hostEl.getAttribute?.('data-dock-open') === '0') return true;
    }
    if ((ctx?.hostEl || ctx?.shadow) && !dockEl) return true;
    return false;
  }

  function renderSlots(ct, ctx, tabId) {
    const srcs = [ctx?.slots, typeof globalThis !== 'undefined' ? globalThis.__agPrismDockSlots : null, typeof window !== 'undefined' ? window.__agPrismDockSlots : null].filter(Boolean);
    const list = [], seen = new Set();
    for (const s of new Set(srcs)) {
      const v = typeof s.get === 'function' ? s.get(tabId) : Array.isArray(s) ? s.filter((x) => x && (x.tab === tabId || x.tabId === tabId)).sort((a, b) => (Number(a.order) || 100) - (Number(b.order) || 100)) : s[tabId];
      if (Array.isArray(v)) list.push(...v); else if (v) list.push(v);
    }
    list.forEach((e, i) => {
      if (!e || seen.has(e)) return; seen.add(e);
      const sid = String(e.id || `${tabId}-${i}`), w = mk(ctx, 'div', 'prism-slot', null, { 'data-prism-slot': sid, 'data-dock-slot-id': sid });
      let o = null; try { o = typeof e === 'function' ? e(w, ctx) : typeof e.render === 'function' ? e.render(w, ctx) : e.nodeType === 1 ? e : e.element?.nodeType === 1 ? e.element : null; } catch {}
      if (o?.nodeType === 1 && o !== w) w.appendChild(o);
      if (w.children?.length || w.textContent?.trim()) ct.appendChild(w);
    });
  }

  function makeGeoBadge(ctx, id) {
    const b = css(mk(ctx, 'div', `prism-mascot-badge prism-mascot-badge-${id}`, null, { 'aria-hidden': 'true' }), { display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 8px', borderRadius: '8px' });
    const cols = id === 'off' ? ['#64748b'] : (id === 'quad' || id === 'quad-minis') ? ['#d97757', '#947fd6', '#d7dfef', '#4e6fff'] : ['#d97757', '#947fd6'];
    for (const hex of cols) b.appendChild(css(mk(ctx, 'span', 'prism-geo-pip'), { display: 'inline-block', width: id === 'off' ? '12px' : '9px', height: id === 'off' ? '4px' : '9px', borderRadius: id === 'off' ? '999px' : '2px', background: hex }));
    if (id === 'minis' || id === 'quad-minis') for (let i = 0; i < 3; i++) b.appendChild(css(mk(ctx, 'span', 'prism-geo-mini'), { display: 'inline-block', width: '5px', height: '5px', borderRadius: '999px', background: '#fb923c' }));
    return b;
  }

  // 当按需舞台包未下发时的极简离线 5 槽位切换兜底（零报错、可交互写回配置）
  function openLiteFallbackStage(ctx, inlineHost, syncRoster) {
    const wrap = css(mk(ctx, 'div', 'prism-tavern-stage', null, { 'data-testid': 'prism-star-tavern-stage' }), { display: 'flex', flexDirection: 'column', gap: '8px' });
    wrap.appendChild(mk(ctx, 'div', 'prism-row-desc', tr(ctx, 'masTavern2dNote')));
    const grid = css(mk(ctx, 'div', 'prism-tavern-slots', null, { 'data-testid': 'prism-star-tavern-slots' }), { display: 'grid', gridTemplateColumns: 'repeat(5,minmax(0,1fr))', gap: '6px' });
    const btns = [];
    const sync = () => {
      const r = parseSpec(getCfg(ctx).mascot);
      SLOTS.forEach((sl, i) => {
        const on = sl.key === 'm' ? r.minis : r[sl.key] > 0;
        btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
        btns[i].setAttribute('data-active', on ? '1' : '0');
        css(btns[i], { borderColor: on ? `rgba(${sl.rayA},.72)` : BD, background: on ? `rgba(${sl.rayA},.16)` : 'var(--recessed,rgba(148,163,184,.08))' });
      });
    };
    SLOTS.forEach((sl) => {
      const b = css(mk(ctx, 'button', 'dock-btn', tr(ctx, sl.lk), { type: 'button', 'data-testid': `prism-tavern-slot-${sl.key}`, 'data-tavern-slot': sl.key }), { border: `1px solid ${BD}`, borderRadius: '9px', fontSize: '11px' });
      b.addEventListener('click', (e) => {
        e?.stopPropagation?.();
        const next = parseSpec(getCfg(ctx).mascot);
        if (sl.key === 'm') next.minis = !next.minis; else next[sl.key] = next[sl.key] > 0 ? 0 : 1;
        const enc = encodeSpec(next);
        applyMascot(ctx, enc, { rerender: false });
        sync(); syncRoster(enc);
      });
      btns.push(b); grid.appendChild(b);
    });
    sync(); wrap.appendChild(grid);
    let modalH = null;
    const dispose = (closeModalToo = false) => {
      if (closeModalToo && modalH?.close) { const m = modalH; modalH = null; try { m.close(); } catch {} }
      if (wrap.parentNode === inlineHost) try { wrap.remove?.(); } catch {}
      if (activeCleanup === dispose) activeCleanup = null;
    };
    activeCleanup = dispose;
    if (typeof ctx?.openModal === 'function') {
      modalH = ctx.openModal({ title: tr(ctx, 'masTavernTitle'), content: wrap, actions: [{ label: tr(ctx, 'masTavernClose'), variant: 'primary', onClick: (c) => { c(true); } }], onClose: () => dispose(false), onCancel: () => dispose(false) });
    } else if (inlineHost) { clr(inlineHost); inlineHost.appendChild(wrap); inlineHost.hidden = false; }
  }

  function makeSec(ctx, kit, opts) {
    if (kit?.section) return kit.section(ctx, opts);
    const s = mk(ctx, 'section', 'dock-group prism-card', null, opts.attrs), h = mk(ctx, 'div', 'group-head');
    h.appendChild(mk(ctx, 'h3', 'group-title', opts.title)); s.appendChild(h);
    for (const c of opts.children || []) if (c) s.appendChild(c);
    return s;
  }

  function renderMascot(container, ctx) {
    if (!container) return;
    disposeStage(true);
    clr(container);

    const kit = getKit(ctx), root = mk(ctx, 'div', 'prism-tab-body', null, { 'data-prism-tab': 'mascot' });
    const curRaw = () => normRaw(getCfg(ctx).mascot);

    // 1. 桌宠阵容预设区（使用 UI Kit，彻底消除内部编码外露，仅展示可读出战阵容芯片）
    const rosterBox = mk(ctx, 'div', 'prism-roster-badge', null, { 'data-testid': 'prism-mascot-lineup' });
    const rosterChips = mk(ctx, 'div', 'prism-roster-chips');
    const rosterHint = mk(ctx, 'div', 'prism-row-desc', tr(ctx, 'rHint'));
    rosterBox.appendChild(mk(ctx, 'span', 'prism-row-label', tr(ctx, 'masTavernLineup')));
    rosterBox.appendChild(rosterChips); rosterBox.appendChild(rosterHint);

    const presets = [['crab', 'masCrab', 'mCrabS'], ['minis', 'masMinis', 'mMiniS'], ['quad', 'masQuad', 'mQuadS'], ['quad-minis', 'masQuadMinis', 'mQMinS'], ['off', 'masOff', 'mOffS']];
    const grid = mk(ctx, 'div', 'mascot-grid', null, { role: 'radiogroup', 'aria-label': tr(ctx, 'masGrpRoster') }), cards = [];
    const resetBtn = kit?.resetButton ? kit.resetButton(ctx, { key: 'mascot', defaultValue: 'crab', value: curRaw() }) : ctx?.renderResetDot?.('mascot', 'crab');

    const syncRoster = (raw) => {
      const val = normRaw(raw), std = isStdId(val), spec = parseSpec(val);
      for (const c of cards) { const a = std && c.getAttribute('data-mascot-preset') === val; c.setAttribute('aria-checked', a ? 'true' : 'false'); if (a) c.setAttribute('data-active', '1'); else c.removeAttribute('data-active'); }
      clr(rosterChips);
      let cnt = 0;
      for (const sl of SLOTS) {
        if (!(sl.key === 'm' ? spec.minis : spec[sl.key] > 0)) continue;
        cnt += 1; const ch = mk(ctx, 'span', 'prism-roster-chip', tr(ctx, sl.lk), { 'data-mascot-role': sl.key });
        if (ch.style) ch.style.borderColor = sl.hex; rosterChips.appendChild(ch);
      }
      if (!cnt) rosterChips.appendChild(mk(ctx, 'span', 'prism-roster-chip', tr(ctx, 'masOff'), { 'data-mascot-role': 'off' }));
      rosterHint.hidden = std;
      if (resetBtn) { const mod = val !== 'crab'; resetBtn.hidden = !mod; resetBtn.classList?.toggle?.('is-modified', mod); }
    };

    for (const [id, tk, sk] of presets) {
      const card = mk(ctx, 'button', 'prism-mascot-card', null, { type: 'button', role: 'radio', 'data-mascot-preset': id });
      card.appendChild(makeGeoBadge(ctx, id)); card.appendChild(mk(ctx, 'span', 'prism-mascot-title', tr(ctx, tk))); card.appendChild(mk(ctx, 'span', 'prism-mascot-sub', tr(ctx, sk)));
      card.addEventListener('click', (e) => { e?.stopPropagation?.(); syncRoster(id); applyMascot(ctx, id); });
      cards.push(card); grid.appendChild(card);
    }
    syncRoster(curRaw());

    const gSquad = makeSec(ctx, kit, { id: 'mascot-squad', title: tr(ctx, 'masGrpRoster'), children: [mk(ctx, 'div', 'prism-row-desc', tr(ctx, 'gMasD')), rosterBox, grid], attrs: { 'data-prism-group': 'mascot-squad' } });
    if (resetBtn) gSquad.querySelector?.('.group-head')?.appendChild(resetBtn);
    root.appendChild(gSquad);

    // 2. 星辰像素酒馆按需卡片（关闭态 0 画布 0 开销，按需走 RPC mascot-stage-open 下发舞台引擎与面板）
    let loading = false, openBtn = null, swBtn = null;
    const inlineHost = mk(ctx, 'div', 'prism-tavern-inline', null, { 'data-testid': 'prism-mascot-tavern-inline' });
    inlineHost.hidden = true;

    const setTavern = (on) => {
      tavernOn = Boolean(on);
      if (swBtn) { swBtn.setAttribute('aria-checked', tavernOn ? 'true' : 'false'); swBtn.classList?.toggle?.('is-on', tavernOn); }
      if (!tavernOn) { disposeStage(true); clr(inlineHost); inlineHost.hidden = true; }
    };

    const openStage = async (e, b) => {
      e?.stopPropagation?.();
      if (loading) return;
      const btn = b || openBtn;
      if (!tavernOn) setTavern(true);
      disposeStage(true);
      if ((!getPanel(ctx) || !getEngine(ctx)) && typeof ctx?.callDock === 'function') {
        loading = true; if (btn) { btn.disabled = true; btn.textContent = tr(ctx, 'masTavernOpening'); }
        try { await ctx.callDock('mascot-stage-open', {}); } catch {}
        loading = false; if (btn) { btn.disabled = false; btn.textContent = tr(ctx, 'masTavernOpen'); }
      }
      if (!tavernOn || isDockClosedOrHidden(root, ctx)) return;
      const panel = getPanel(ctx);
      if (panel) {
        const w = getWin(ctx);
        const stageWin = w && !w.requestAnimationFrame && typeof setTimeout === 'function'
          ? new Proxy(w, {
              get(t, p, r) {
                if (p === 'requestAnimationFrame') return (fn) => { const id = setTimeout(() => fn(Date.now()), 33); id?.unref?.(); return id; };
                if (p === 'cancelAnimationFrame') return (id) => clearTimeout(id);
                const v = Reflect.get(t, p, r);
                return typeof v === 'function' ? v.bind(t) : v;
              },
            })
          : w;
        const stageCtx = stageWin === w ? ctx : { ...ctx, win: stageWin };
        const handle = panel.openStage(stageCtx, {
          tr: (k) => tr(ctx, k), parseRosterSpec: parseSpec, encodeRosterSpec: encodeSpec,
          applyMascotConfig: applyMascot, onRosterUpdated: syncRoster, inlineFallbackHost: inlineHost,
          onDispose: (fn) => { if (activeCleanup === fn) activeCleanup = null; },
        });
        if (handle?.dispose) activeCleanup = handle.dispose;
      } else {
        openLiteFallbackStage(ctx, inlineHost, syncRoster);
      }
    };

    const togRow = kit?.toggleRow
      ? kit.toggleRow(ctx, { key: 'starTavern', title: tr(ctx, 'masTavernEnable'), desc: tr(ctx, 'masTavernDesc'), checked: tavernOn, reset: false, testId: 'prism-mascot-tavern-toggle', onChange: setTavern })
      : mk(ctx, 'div', 'ctrl-row');
    if (!kit?.toggleRow) {
      const sw = mk(ctx, 'button', tavernOn ? 'prism-switch is-on' : 'prism-switch', null, { type: 'button', role: 'switch', 'aria-checked': tavernOn ? 'true' : 'false', 'data-testid': 'prism-mascot-tavern-toggle' });
      sw.addEventListener('click', () => setTavern(!tavernOn));
      togRow.appendChild(mk(ctx, 'span', 'ctrl-label', tr(ctx, 'masTavernEnable'))); togRow.appendChild(sw);
    }
    swBtn = togRow.querySelector?.('[data-testid="prism-mascot-tavern-toggle"]') || null;

    const actRow = kit?.actionRow
      ? kit.actionRow(ctx, { key: 'starTavernStage', title: tr(ctx, 'masTavernTitle'), desc: tr(ctx, 'masTavernHint'), buttonLabel: tr(ctx, 'masTavernOpen'), buttonClass: 'btn-primary', action: 'open-star-tavern', testId: 'prism-mascot-tavern-open', onClick: openStage })
      : mk(ctx, 'div', 'ctrl-row');
    if (!kit?.actionRow) {
      const b = mk(ctx, 'button', 'btn-primary', tr(ctx, 'masTavernOpen'), { type: 'button', 'data-testid': 'prism-mascot-tavern-open' });
      b.addEventListener('click', (e) => openStage(e, b));
      actRow.appendChild(mk(ctx, 'span', 'ctrl-label', tr(ctx, 'masTavernTitle'))); actRow.appendChild(b);
    }
    openBtn = actRow.querySelector?.('[data-testid="prism-mascot-tavern-open"]') || null;

    root.appendChild(makeSec(ctx, kit, { id: 'mascot-tavern', title: tr(ctx, 'masTavernTitle'), children: [togRow, actRow, inlineHost], attrs: { 'data-prism-group': 'mascot-tavern', 'data-testid': 'prism-mascot-tavern-card' } }));

    // 3. 停用桌宠并隐藏页签
    const footer = mk(ctx, 'footer', 'prism-quiet-strip', null, { 'data-prism-group': 'mascot-footer' });
    footer.appendChild(mk(ctx, 'p', 'prism-quiet-note', tr(ctx, 'mNote')));
    const disBtn = mk(ctx, 'button', 'prism-btn-danger-ghost', tr(ctx, 'masDisableBtn'), { type: 'button', 'data-prism-action': 'disable-mascot', 'data-mascot-disable': '1' });
    disBtn.addEventListener('click', (e) => {
      e?.stopPropagation?.();
      if (typeof ctx?.openModal !== 'function') return;
      disposeStage(true);
      const body = mk(ctx, 'div', 'dock-modal-body prism-modal-body');
      body.appendChild(mk(ctx, 'p', 'prism-modal-desc', tr(ctx, 'masDisableDesc')));
      const chkLbl = mk(ctx, 'label', 'prism-modal-check');
      const chk = mk(ctx, 'input', 'prism-modal-checkbox', null, { type: 'checkbox', 'data-testid': 'prism-mascot-disable-clear-cache' });
      chkLbl.appendChild(chk); chkLbl.appendChild(mk(ctx, 'span', null, tr(ctx, 'masDisableClearCache')));
      const errEl = mk(ctx, 'div', 'dock-form-error');
      body.appendChild(chkLbl); body.appendChild(errEl);
      ctx.openModal({
        title: tr(ctx, 'masDisableTitle'), content: body, confirmText: tr(ctx, 'masDisableBtn'), cancelText: tr(ctx, 'confirmCancel'), danger: true,
        onConfirm: async () => {
          if (typeof ctx.callDock !== 'function') return false;
          errEl.textContent = '';
          try {
            const res = await ctx.callDock('module-disable', { moduleId: 'mascot', clearCache: Boolean(chk.checked) });
            if (res?.ok) {
              setTavern(false); ctx.toast?.(tr(ctx, 'masDisableOk'), 'info');
              await ctx.refresh?.(res.config ? { config: res.config, activeTab: 'appearance' } : { activeTab: 'appearance' });
              if (ctx.state?.activeTab !== 'appearance') ctx.switchTab?.('appearance');
              return true;
            }
            const m = res?.error || tr(ctx, 'err'); errEl.textContent = m; ctx.toast?.(m, 'error'); return false;
          } catch (err) { const m = err?.message || tr(ctx, 'err'); errEl.textContent = m; ctx.toast?.(m, 'error'); return false; }
        },
      });
    });
    footer.appendChild(disBtn); root.appendChild(footer);
    renderSlots(root, ctx, 'mascot'); container.appendChild(root);
  }

  function getMascotSearchItems(ctx) {
    return [
      ['crab', 'masCrab', 'mCrabS', ['crab', 'cat', 'dual']],
      ['minis', 'masMinis', 'mMiniS', ['minis', 'mini crabs']],
      ['quad', 'masQuad', 'mQuadS', ['quad', 'dragon', 'whale']],
      ['quad-minis', 'masQuadMinis', 'mQMinS', ['quad-minis', 'full squad']],
      ['off', 'masOff', 'mOffS', ['off', 'resting', 'disable']],
    ].map(([id, tk, sk, kw]) => ({
      id: `mascot:${id}`, tab: 'mascot', key: 'mascot', value: id, group: 'mascot-squad',
      title: tr(ctx, tk), label: tr(ctx, tk), description: tr(ctx, sk),
      folded: false, disabled: false, selector: `[data-mascot-preset="${id}"]`, keywords: [...kw, 'mascot', id],
    })).concat([
      { id: 'mascot:star-tavern', tab: 'mascot', key: 'mascot', group: 'mascot-tavern', title: tr(ctx, 'masTavernTitle'), label: tr(ctx, 'masTavernTitle'), description: tr(ctx, 'masTavernDesc'), folded: false, disabled: false, selector: '[data-testid="prism-mascot-tavern-open"]', keywords: ['tavern', 'stage', 'star', 'pixel', 'mascot', '酒馆', '舞台'] },
      { id: 'mascot:disable-tab', tab: 'mascot', key: 'hiddenDockTabs', group: 'mascot-footer', title: tr(ctx, 'masDisableBtn'), label: tr(ctx, 'masDisableBtn'), description: tr(ctx, 'mNote'), folded: false, disabled: false, selector: '[data-prism-action="disable-mascot"]', keywords: ['disable', 'hide tab', 'clear cache', 'mascot'] },
    ]);
  }

  return { render: renderMascot, getSearchItems: getMascotSearchItems };
});
