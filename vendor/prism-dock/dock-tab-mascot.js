// Obsidian Prism Dock tab: 'mascot' (optional hideable pixel mascot squad).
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

  const I18N = {
    gMas: '桌面像素宠物阵容|桌面像素寵物陣容|Mascot Squad|マスコット編成|마스코트 편성|Escuadrón|Mascottes|Maskottchen|Maskot Takımı',
    gMasD: '选择输入框上方的像素宠物预设|選擇輸入框上方的像素寵物預設|Pixel mascot preset above composer|入力欄上部のマスコット|입력창 위 마스코트|Elige mascotas píxel|Formation de mascottes|Maskottchen wählen|Maskot kadrosu seç',
    mCrab: '经典双宠|經典雙寵|Classic Dual|定番ペア|클래식 듀얼|Dúo clásico|Duo classique|Klassisches Duo|Klasik İkili',
    mCrabS: 'Claude 蟹 + Gemini 猫|Claude 蟹 + Gemini 貓|Crab + Cat|カニ + ネコ|크랩 + 캣|Cangrejo + Gato|Crabe + Chat|Krabbe + Katze|Yengeç + Kedi',
    mMini: '双宠 + 三迷你蟹|雙寵 + 三迷你蟹|Dual + Minis|ペア + ミニ蟹|듀얼 + 미니 크랩|Dúo + Minis|Duo + Minis|Duo + Minis|İkili + Miniler',
    mMiniS: '双宠外加迷你护卫蟹|雙寵外加迷你護衛蟹|Dual + 3 mini crabs|定番 + ミニ蟹×3|듀얼 + 미니 크랩 3|Dúo + 3 minis|Duo + 3 minis|Duo + 3 Minis|İkili + 3 mini',
    mQuad: '四宠全员|四寵全員|Quad Squad|4匹全員|4마리 합동|Cuarteto|Quatuor|Quartett|Dörtlü Kadro',
    mQuadS: '蟹 · 猫 · 白龙 · 蓝鲸|蟹 · 貓 · 白龍 · 藍鯨|Crab · Cat · Dragon · Whale|カニ・ネコ・白龍・クジラ|크랩·캣·백룡·고래|4 especies|4 espèces|Alle vier|4 maskot',
    mQMin: '四宠 + 三迷你蟹|四寵 + 三迷你蟹|Quad + Minis|4匹 + ミニ蟹|4마리 + 미니 크랩|Cuarteto + Minis|Quatuor + Minis|Quartett + Minis|Dörtlü + Miniler',
    mQMinS: '全员满编热闹登场|全員滿編熱鬧登場|All four + 3 mini crabs|全員 + ミニ蟹×3|전원 + 미니 크랩 3|Todos + 3 minis|Tous + 3 minis|Alle + 3 Minis|Tümü + 3 mini',
    mOff: '全员休息|全員休息|All Resting (Off)|全員お休み|전원 휴식|Desactivado|Désactivé|Aus (Ruhend)|Kapalı',
    mOffS: '隐藏桌宠但保留标签页|隱藏桌寵但保留分頁|Hide mascots, keep tab|非表示（タブ維持）|숨김 (탭 유지)|Ocultar y mantener|Masquer, garder onglet|Ausblenden, Tab behalten|Gizle, sekmeyi koru',
    rLbl: '自定义阵容|自訂陣容|Custom Roster|カスタム編成|커스텀 편성|Equipo propio|Équipe perso|Eigene Besetzung|Özel Kadro',
    rHint: '点击预设卡可切回预设模式|點擊預設卡可切回預設模式|Pick a preset card to switch back|プリセットで標準に戻ります|프리셋 카드로 전환|Pulsa un preajuste|Choisissez un préréglage|Voreinstellung wählen|Ön ayar seçin',
    spC: 'Claude 蟹|Claude 蟹|Crab|カニ|크랩|Cangrejo|Crabe|Krabbe|Yengeç',
    spK: 'Gemini 猫|Gemini 貓|Cat|ネコ|캣|Gato|Chat|Katze|Kedi',
    spD: 'GPT 白龙|GPT 白龍|Dragon|白龍|백룡|Dragón|Dragon|Drache|Ejderha',
    spW: 'DeepSeek 蓝鲸|DeepSeek 藍鯨|Whale|クジラ|고래|Ballena|Baleine|Wal|Balina',
    spM: '+3 迷你蟹|+3 迷你蟹|+3 Minis|+3 ミニ蟹|+3 미니|+3 Minis|+3 Minis|+3 Minis|+3 Mini',
    mNote: '不用桌宠时可停用并隐藏此页签|不用桌寵時可停用並隱藏此分頁|Not using mascots? Disable & hide tab.|不要時は無効化して非表示可|미사용 시 끄고 숨길 수 있음|Desactiva y oculta esta pestaña|Désactivez et masquez cet onglet|Deaktivieren & Tab ausblenden|Kapat ve sekmeyi gizle',
    mDis: '停用桌宠并隐藏标签页|停用桌寵並隱藏分頁|Disable Mascot & Hide Tab|無効化＆非表示|끄기 및 숨기기|Desactivar y ocultar|Désactiver et masquer|Deaktivieren & ausblenden|Kapat ve Gizle',
    mModT: '停用并隐藏桌面宠物？|停用並隱藏桌面寵物？|Disable Mascot & Hide Tab?|マスコット無効化？|마스코트를 숨길까요?|¿Desactivar mascota?|Masquer la mascotte ?|Maskottchen ausblenden?|Maskot kapatılsın mı?',
    mModD: '先保存快照，再关闭宠物并隐藏本标签页|先儲存快照，再關閉寵物並隱藏本分頁|Saves snapshot before hiding tab.|スナップショット保存後に非表示|스냅샷 저장 후 숨깁니다|Guarda instantánea antes|Instantané avant masquage|Snapshot vor Ausblenden|Önce anlık görüntü kaydeder',
    mChk: '同时重置桌面宠物互动记录与本地缓存|同時重設桌面寵物互動紀錄與本機快取|Also reset mascot interaction history & local cache|交流履歴とキャッシュも初期化|상호작용 기록 및 캐시 초기화|Restablecer historial y caché|Réinitialiser historique et cache|Verlauf & Cache zurücksetzen|Geçmişi ve önbelleği sıfırla',
    cancel: '取消|取消|Cancel|キャンセル|취소|Cancelar|Annuler|Abbrechen|İptal',
    mDisOk: '已停用桌面宠物并隐藏标签页|已停用桌面寵物並隱藏分頁|Mascot disabled & tab hidden|マスコットを無効化しました|마스코트 비활성화됨|Mascota desactivada|Mascotte désactivée|Maskottchen deaktiviert|Maskot kapatıldı',
    err: '操作失败|操作失敗|Action failed|操作失敗|작업 실패|Error|Échec|Fehler|İşlem başarısız',
  };

  function normLang(raw) {
    const s = typeof raw === 'string' ? raw.trim().toLowerCase().replace(/_/g, '-') : '';
    if (!s || s === 'auto') return 'en';
    if (/^zh-(tw|hk|mo|hant)/.test(s)) return 'zh-TW';
    if (s === 'zh' || s.startsWith('zh-') || s === 'yue' || s.startsWith('yue-')) return 'zh-CN';
    for (const loc of ['ja', 'ko', 'es', 'fr', 'de', 'tr']) if (s === loc || s.startsWith(loc + '-')) return loc;
    return 'en';
  }

  const getCfg = (ctx) => (ctx && ctx.state ? ctx.state.config || ctx.state.cfg || {} : {});

  function tr(ctx, key) {
    if (ctx && typeof ctx.t === 'function') {
      try { const r = ctx.t(key); if (typeof r === 'string' && r.trim() && r !== key) return r; } catch {}
    }
    const cfg = getCfg(ctx), st = (ctx && ctx.state) || {};
    const raw = I18N[key];
    if (!raw) return key;
    const parts = raw.split('|');
    return parts[LOC_IDX[normLang(ctx?.lang || st.lang || st.locale || cfg.language || cfg.lang)] ?? 2] ?? parts[2];
  }

  function mk(ctx, tag, cls, text, attrs) {
    const doc = (ctx && ctx.doc) || (typeof document !== 'undefined' ? document : null);
    const n = (ctx && typeof ctx.el === 'function') ? ctx.el(tag) : doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    if (attrs) for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
    return n;
  }

  const clearNode = (n) => {
    if (!n) return;
    if (typeof n.replaceChildren === 'function') { n.replaceChildren(); return; }
    while (n.firstChild) n.removeChild(n.firstChild);
  };

  function setHidden(el, hide) {
    if (!el) return;
    el.hidden = Boolean(hide);
    if (hide) { el.setAttribute('hidden', ''); el.setAttribute('data-collapsed', '1'); el.setAttribute('aria-hidden', 'true'); if (el.style) el.style.display = 'none'; }
    else { el.removeAttribute('hidden'); el.removeAttribute('data-collapsed'); el.removeAttribute('aria-hidden'); if (el.style) el.style.display = ''; }
  }

  function attachDot(ctx, host, key) {
    try { const d = ctx?.renderResetDot?.(key); if (d && d.nodeType === 1) host.appendChild(d); } catch {}
  }

  function doPatch(ctx, patch) {
    try {
      const r = ctx?.patchConfig?.(patch);
      if (r && typeof r.catch === 'function') r.catch((e) => ctx.toast?.(e?.message || tr(ctx, 'err'), 'error'));
    } catch (e) { ctx?.toast?.(e?.message || tr(ctx, 'err'), 'error'); }
  }

  function renderSlots(container, ctx, tabId) {
    const g = typeof globalThis !== 'undefined' ? globalThis.__agPrismDockSlots : null;
    const w = typeof window !== 'undefined' ? window.__agPrismDockSlots : null;
    const sources = [];
    for (const src of [ctx && ctx.slots, g, w]) if (src && !sources.includes(src)) sources.push(src);
    const list = [];
    for (const slots of sources) {
      if (typeof slots.get === 'function') { const v = slots.get(tabId); if (Array.isArray(v)) list.push(...v); else if (v) list.push(v); }
      else if (Array.isArray(slots)) list.push(...slots.filter((s) => s && (s.tab === tabId || s.tabId === tabId)).sort((a, b) => (Number(a.order) || 100) - (Number(b.order) || 100)));
      else if (typeof slots === 'object') { const v = slots[tabId]; if (Array.isArray(v)) list.push(...v); else if (v) list.push(v); }
    }
    const seen = new Set();
    for (let i = 0; i < list.length; i++) {
      const ent = list[i]; if (!ent || seen.has(ent)) continue;
      seen.add(ent);
      const sid = String(ent.id || `${tabId}-${i}`);
      const wrap = mk(ctx, 'div', 'prism-slot', null, { 'data-prism-slot': sid, 'data-dock-slot-id': sid });
      let out = null;
      try {
        if (typeof ent === 'function') out = ent(wrap, ctx);
        else if (typeof ent.render === 'function') out = ent.render(wrap, ctx);
        else if (ent.nodeType === 1) out = ent;
        else if (ent.element?.nodeType === 1) out = ent.element;
      } catch {}
      if (out && out.nodeType === 1 && out !== wrap) wrap.appendChild(out);
      if (wrap.children?.length || wrap.textContent?.trim()) container.appendChild(wrap);
    }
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
    if (typeof raw !== 'string' || !raw.startsWith('r:')) return null;
    const m = /^r:(?:([ckdw][0-4](?:,[ckdw][0-4])*)?(\+m)?)$/.exec(raw);
    if (!m) return null;
    const map = { c: ['spC', '#d97757'], k: ['spK', '#947fd6'], d: ['spD', '#d7dfef'], w: ['spW', '#4e6fff'] }, tokens = [];
    if (m[1]) for (const p of m[1].split(',')) if (Number(p.slice(1)) > 0 && map[p[0]]) tokens.push({ k: map[p[0]][0], c: map[p[0]][1] });
    return { raw, tokens, minis: Boolean(m[2]) };
  }

  function renderMascot(container, ctx) {
    if (!container) return;
    clearNode(container);
    const cfg = getCfg(ctx), rawM = cfg.mascot === 'dual' ? 'crab' : (typeof cfg.mascot === 'string' && cfg.mascot ? cfg.mascot : 'crab');
    const roster = parseRoster(rawM), root = mk(ctx, 'div', 'prism-tab-body', null, { 'data-prism-tab': 'mascot' });

    const gSquad = mk(ctx, 'section', 'prism-card', null, { 'data-prism-group': 'mascot-squad' });
    const hdr = mk(ctx, 'div', 'prism-row-title-line');
    hdr.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gMas')));
    attachDot(ctx, hdr, 'mascot');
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
      card.addEventListener('click', (ev) => { ev?.stopPropagation?.(); sync(id); setHidden(rosterBox, true); doPatch(ctx, { mascot: id }); });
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
      const chkLbl = mk(ctx, 'label', 'prism-modal-check');
      const chk = mk(ctx, 'input', 'prism-modal-checkbox', null, { type: 'checkbox', 'data-testid': 'prism-mascot-disable-clear-cache' });
      chkLbl.appendChild(chk);
      chkLbl.appendChild(mk(ctx, 'span', null, tr(ctx, 'mChk')));
      body.appendChild(chkLbl);
      const errEl = mk(ctx, 'div', 'dock-form-error');
      body.appendChild(errEl);
      ctx.openModal({
        title: tr(ctx, 'mModT'),
        content: body,
        confirmText: tr(ctx, 'mDis'),
        cancelText: tr(ctx, 'cancel'),
        danger: true,
        onConfirm: async () => {
          if (typeof ctx.callDock !== 'function') return false;
          errEl.textContent = '';
          try {
            const res = await ctx.callDock('module-disable', { moduleId: 'mascot', clearCache: Boolean(chk.checked) });
            if (res?.ok) {
              ctx.toast?.(tr(ctx, 'mDisOk'), 'info');
              await ctx.refresh?.(res.config ? { config: res.config, activeTab: 'appearance' } : { activeTab: 'appearance' });
              if (ctx.state?.activeTab !== 'appearance') ctx.switchTab?.('appearance');
              return true;
            }
            const msg = res?.error || tr(ctx, 'err');
            errEl.textContent = msg;
            ctx.toast?.(msg, 'error');
            return false;
          } catch (e) {
            const msg = e?.message || tr(ctx, 'err');
            errEl.textContent = msg;
            ctx.toast?.(msg, 'error');
            return false;
          }
        },
      });
    });
    footer.appendChild(disBtn); root.appendChild(footer);
    renderSlots(root, ctx, 'mascot');
    container.appendChild(root);
  }

  function getMascotSearchItems(ctx) {
    return [
      ['crab', 'mCrab', 'mCrabS', ['crab', 'cat', 'dual']],
      ['minis', 'mMini', 'mMiniS', ['minis', 'mini crabs']],
      ['quad', 'mQuad', 'mQuadS', ['quad', 'dragon', 'whale']],
      ['quad-minis', 'mQMin', 'mQMinS', ['quad-minis', 'full squad']],
      ['off', 'mOff', 'mOffS', ['off', 'resting', 'disable']],
    ].map(([id, tk, sk, kw]) => ({
      id: `mascot:${id}`, tab: 'mascot', key: 'mascot', value: id, group: 'mascot-squad',
      title: tr(ctx, tk), label: tr(ctx, tk), description: tr(ctx, sk),
      folded: false, disabled: false, selector: `[data-mascot-preset="${id}"]`, keywords: [...kw, 'mascot', id],
    })).concat([{
      id: 'mascot:disable-tab', tab: 'mascot', key: 'hiddenDockTabs', group: 'mascot-footer',
      title: tr(ctx, 'mDis'), label: tr(ctx, 'mDis'), description: tr(ctx, 'mNote'),
      folded: false, disabled: false, selector: '[data-prism-action="disable-mascot"]', keywords: ['disable', 'hide tab', 'clear cache', 'mascot'],
    }]);
  }

  return { render: renderMascot, getSearchItems: getMascotSearchItems };
});
