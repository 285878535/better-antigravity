(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.__agCsUsageCore = factory();
})(typeof globalThis < 'u' ? globalThis : window, () => {
  const fin = Number.isFinite, numOr = (v) => (typeof v === 'bigint' ? Number(v) : v), isObj = (v) => !!(v && typeof v === 'object');
  const toNum = (v) => { const n = typeof v === 'number' || typeof v === 'bigint' || typeof v === 'string' ? Number(v) : 0; return fin(n) ? n : 0; };
  const L8 = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];
  const resolveLang = (l) => {
    if (l === true) return 'zh-CN';
    const lo = String(l || '').trim().toLowerCase();
    return !lo ? 'en' : /^yue(?:$|[-_])/.test(lo) ? 'zh-CN' : /^zh(?:$|[-_])/.test(lo) ? (/tw|hk|mo|hant/.test(lo) ? 'zh-TW' : 'zh-CN') : lo.match(/^(en|ja|ko|es|fr|de|tr)(?:$|[-_])/)?.[1] || 'en';
  };
  const pick8 = (arr, l) => { const i = L8.indexOf(resolveLang(l)); return arr[i >= 0 ? i : 2] ?? arr[2]; };
  const HOME_RANGES = 'all|0|全部,全部,All,全期間,전체,Todo,Tout,Alle,Tümü;30d|30|30 天,30 天,30d,30日間,30일,30d,30j,30T,30 gün;7d|7|7 天,7 天,7d,7日間,7일,7d,7j,7T,7 gün'.split(';').map((s) => {
    const [id, d, ls] = s.split('|'), a = ls.split(',');
    return { id, days: +d, labelZh: a[0], labelEn: a[2], labels: Object.fromEntries(L8.map((k, i) => [k, a[i]])) };
  });

  const wrapTitle = (s, l, r) => (s[0] === l ? s : l + s + r);
  const HOME_BOOKS = `tao|7607|道德经|道德經|老子（道徳経）|Tao Te Ching
yellow|7778|黄色壁纸|黃色壁紙|黄色い壁紙|The Yellow Wallpaper
meta|27557|变形记|變形記|変身|Metamorphosis
jekyll|34713|化身博士||ジーキル博士とハイド氏|The Strange Case of Dr Jekyll and Mr Hyde
alice|37248|爱丽丝漫游奇境|愛麗絲夢遊仙境|不思議の国のアリス|Alice's Adventures in Wonderland
animal|39000|动物农场|動物農莊|動物農場|Animal Farm
carol|40306|圣诞颂歌|小氣財神|クリスマス・キャロル|A Christmas Carol
wild|42383|野性的呼唤|野性的呼喚|野生の呼び声|The Call of the Wild
time|42817|时间机器|時間機器|タイム・マシン|The Time Machine
oz|51004|绿野仙踪|綠野仙蹤|オズの魔法使い|The Wonderful Wizard of Oz
darkness|52163|黑暗之心||闇の奥|Heart of Darkness
faust|53930|浮士德||ファウスト|Faust
screw|57484|螺丝在拧紧|碧廬冤孽|ねじの回転|The Turn of the Screw
aesop|60707|伊索寓言||イソップ寓話|Aesop's Fables
peter|63821|彼得·潘|小飛俠彼得潘|ピーター・パン|Peter Pan
gatsby|65763|了不起的盖茨比|大亨小傳|グレート・ギャツビー|The Great Gatsby
prince|66670|君主论|君王論|君主論|The Prince
invisible|68163|隐形人|隱形人|透明人間|The Invisible Man
andersen|73931|安徒生童话|安徒生童話|アンデルセン童話集|Andersen's Fairy Tales
worlds|80168|世界大战|世界大戰|宇宙戦争|The War of the Worlds
beyond|89836|善恶的彼岸|善惡的彼岸|善悪の彼岸|Beyond Good and Evil
whitefang|96418|白牙||白い牙|White Fang
meditations|96973|沉思录|沉思錄|自省録|Meditations
frankenstein|97886|弗兰肯斯坦|科學怪人|フランケンシュタイン|Frankenstein
stone|100000|哈利·波特与魔法石|哈利波特：神秘的魔法石|ハリー・ポッターと賢者の石|Harry Potter and the Philosopher's Stone
dorian|106339|道林·格雷的画像|格雷的畫像|ドリアン・グレイの肖像|The Picture of Dorian Gray
tolive|115000|活着|活著|生きる|To Live
hobbit|123000|霍比特人|哈比人歷險記|ホビットの冒険|The Hobbit
grimm|132467|格林童话|格林童話|グリム童話集|Grimms' Fairy Tales
1984|136278|一九八四||1984年|Nineteen Eighty-Four
sherlock|138725|福尔摩斯冒险史|福爾摩斯冒險史|シャーロック・ホームズの冒険|The Adventures of Sherlock Holmes
gulliver|138958|格列佛游记|格列佛遊記|ガリヴァー旅行記|Gulliver's Travels
walden|152659|瓦尔登湖|湖濱散記|ウォールデン 森の生活|Walden
crusoe|153596|鲁滨逊漂流记|魯賓遜漂流記|ロビンソン・クルーソー|Robinson Crusoe
huck|154263|哈克贝利·费恩历险记|頑童歷險記|ハックルベリー・フィンの冒険|Adventures of Huckleberry Finn
divine|157765|神曲||神曲|The Divine Comedy
bovary|159575|包法利夫人||ボヴァリー夫人|Madame Bovary
zarathustra|161488|查拉图斯特拉如是说|查拉圖斯特拉如是說|ツァラトゥストラはこう語った|Thus Spoke Zarathustra
pride|171701|傲慢与偏见|傲慢與偏見|高慢と偏見|Pride and Prejudice
odyssey|173150|奥德赛|奧德賽|オデュッセイア|The Odyssey
twocities|187333|双城记|雙城記|二都物語|A Tale of Two Cities
threebody|202000|三体|三體|三体|The Three-Body Problem
dracula|213648|德古拉||ドラキュラ|Dracula
expectations|252176|远大前程|孤星血淚|大いなる遺産|Great Expectations
janeeyre|256179|简·爱|簡·愛|ジェイン・エア|Jane Eyre
republic|279539|理想国|理想國|国家|The Republic
crime|285009|罪与罚|罪與罰|罪と罰|Crime and Punishment
leviathan|304696|利维坦|利維坦|リヴァイアサン|Leviathan
moby|306522|白鲸|白鯨記|白鯨|Moby-Dick
darkforest|307000|三体Ⅱ·黑暗森林|三體Ⅱ·黑暗森林|三体II 黒暗森林|The Dark Forest
deathsend|336000|三体Ⅲ·死神永生|三體Ⅲ·死神永生|三体III 死神永生|Death's End
anna|481659|安娜·卡列尼娜||アンナ・カレーニナ|Anna Karenina
karamazov|487590|卡拉马佐夫兄弟|卡拉馬佐夫兄弟|カラマーゾフの兄弟|The Brothers Karamazov
quixote|574243|堂吉诃德|唐吉訶德|ドン・キホーテ|Don Quixote
lotr|625000|魔戒||指輪物語|The Lord of the Rings
kingdoms|638009|三国演义|三國演義|三国志演義|Romance of the Three Kingdoms
montecristo|651128|基督山伯爵|基督山恩仇記|モンテ・クリスト伯|The Count of Monte Cristo
warpeace|769001|战争与和平|戰爭與和平|戦争と平和|War and Peace
journeywest|783200|西游记|西遊記|西遊記|Journey to the West
miserables|801791|悲惨世界|悲慘世界|レ・ミゼラブル|Les Misérables
redchamber|903956|红楼梦|紅樓夢|紅楼夢|Dream of the Red Chamber
watermargin|958242|水浒传|水滸傳|水滸伝|Water Margin
ordinary|998000|平凡的世界||平凡な世界|Ordinary World
harrypotter|1409000|《哈利·波特》全集|《哈利波特》全集|『ハリー・ポッター』全巻|the entire Harry Potter series
losttime|1647000|追忆似水年华|追憶似水年華|失われた時を求めて|In Search of Lost Time`.split('\n').map((row) => {
    const [key, tk, z0, t0, j0, en] = row.split('|');
    const zh = wrapTitle(z0, '《', '》');
    return { key, tokens: +tk, zh, zhTW: t0 ? wrapTitle(t0, '《', '》') : zh, ja: wrapTitle(j0, '『', '』'), en };
  });

  const homeBookTitle = (b, l) => (!b ? '' : (l = resolveLang(l), l === 'zh-CN' ? b.zh : l === 'zh-TW' ? b.zhTW || b.zh : l === 'ja' ? b.ja || b.en : b.en));
  const pad2 = (v) => (v < 10 ? '0' + v : String(v));
  const homeDayKey = (date) => { const d = date instanceof Date ? date : new Date(numOr(date)); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const homeRangeStart = (days, now) => { if (!days) return null; const s = now ? new Date(now.getTime()) : new Date(); s.setHours(0, 0, 0, 0); s.setDate(s.getDate() - days + 1); return homeDayKey(s); };
  const formatHomeCount = (c) => String(Math.round(toNum(c))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const formatHomeHour = (hour, langOrZh) => {
    const h = ((Math.floor(toNum(hour)) % 24) + 24) % 24, h12 = h % 12 || 12, pm = h >= 12 ? 1 : 0, l = resolveLang(langOrZh);
    if (l === 'fr') return h + 'h';
    if (l === 'de') return h + ' Uhr';
    if (l === 'es' || l === 'tr') return h + ':00';
    if (l === 'en') return h12 + (pm ? ' PM' : ' AM');
    const [a, b, s] = pick8(['上午 |下午 | 点', '上午 |下午 | 點', '', '午前 |午後 | 時', '오전 |오후 |시'], l).split('|');
    return (pm ? b : a) + h12 + s;
  };
  const tsToMs = (ts) => {
    if (!ts) return 0;
    if (typeof ts === 'number') return fin(ts) ? ts : 0;
    if (typeof ts === 'string' || typeof ts === 'bigint') {
      const p = typeof ts === 'string' ? Date.parse(ts) : NaN;
      if (p > 0) return p;
      const n = toNum(ts);
      return n > 0 ? (n > 1e11 ? n : n * 1000) : 0;
    }
    const s = toNum(ts.seconds);
    return s > 0 ? s * 1000 + Math.floor(toNum(ts.nanos) / 1e6) : 0;
  };
  const cleanModelName = (val) => {
    const d = String(val?.modelDisplayName || val?.responseModel || val?.modelName || '').trim();
    if (d) return d;
    const m = val?.model, ms = typeof m === 'string' ? m.trim() : '';
    return ms ? (/^\d+$/.test(ms) ? 'Model #' + ms : ms) : m ? 'Model #' + m : 'unknown';
  };
  const eqId = (a, b) => !!(a && b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase());
  const pickS = (...a) => String(a.find(Boolean) || '').trim();
  const isSubagentSummary = (sum, selfId) => {
    if (!isObj(sum)) return false;
    const s = pickS(selfId, sum.cascadeId, sum.id), m = sum.trajectoryMetadata || {}, p = pickS(m.parentConversationId, sum.parentConversationId, sum.parentId), r = pickS(m.rootConversationId, sum.rootConversationId, sum.rootId);
    return !!((p && !eqId(p, s)) || (s && r && !eqId(r, s)) || toNum(m.nestingDepth) > 0 || (sum.subagent === true && !eqId(p, s) && !eqId(r, s)));
  };
  const normalizeWorkspaceLabel = (raw) => { let s = String(raw || '').trim(); if (!s) return ''; try { s = decodeURIComponent(s.replace(/^file:\/\//i, '')); } catch {} return s.replace(/[\\/]+$/, '').split(/[\\/]/).filter(Boolean).pop() || ''; };
  const extractWorkspaceId = (sum, traj) => {
    if (typeof sum?.workspace === 'string' && sum.workspace.trim()) return normalizeWorkspaceLabel(sum.workspace);
    const tm = sum?.trajectoryMetadata, ws = sum?.workspaces || tm?.workspaces || traj?.metadata?.workspaces, f = Array.isArray(ws) ? ws[0] : null;
    return normalizeWorkspaceLabel(f?.workspaceFolderAbsoluteUri || f?.gitRootAbsoluteUri || f?.uri || f?.path || sum?.workspaceUri || sum?.workspacePath || tm?.workspaceUri || '');
  };
  const extractParentConversationId = (sum, traj, selfId) => {
    const s = pickS(selfId, sum?.cascadeId, sum?.id, traj?.cascadeId), tm = sum?.trajectoryMetadata, p = pickS(tm?.parentConversationId, sum?.parentConversationId, sum?.parentId, traj?.metadata?.parentConversationId);
    if (p) return eqId(p, s) ? '' : p;
    const r = pickS(tm?.rootConversationId, sum?.rootConversationId, sum?.rootId);
    return r && s && !eqId(r, s) ? r : '';
  };

  const M_KEYS = 'input,output,cacheRead,cacheWrite,total,calls'.split(',');
  const mkMod = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0, calls: 0 });
  const mkDay = () => ({ ...mkMod(), hours: new Array(24).fill(0), models: {} });
  const addHrs = (t, s) => {
    if (Array.isArray(s)) for (let h = 0; h < 24; h++) t[h] += toNum(s[h]);
    else if (s) for (const k in s) { const h = +k; if (h >= 0 && h < 24) t[h] += toNum(s[k]); }
  };

  const homeHeatGrid = (dayTotalsMap, nowDate) => {
    const today = nowDate ? new Date(nowDate.getTime()) : new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() - 181);
    start.setDate(start.getDate() - start.getDay());
    const cells = [];
    let peak = 0;
    for (const cur = new Date(start); cur <= today; cur.setDate(cur.getDate() + 1)) {
      const key = homeDayKey(cur), tokens = toNum(dayTotalsMap[key]);
      if (tokens > peak) peak = tokens;
      cells.push({ date: key, tokens, level: 0 });
    }
    for (const c of cells) if (c.tokens > 0 && peak > 0) c.level = Math.max(1, Math.min(5, Math.ceil((c.tokens / peak) * 5)));
    return { cells, peak };
  };

  const L8_T = `你的 Token 用量相当于 {c} 本{t}。|您的 Token 用量相當於 {c} 本{t}。|You've used ~{c}× the tokens in {t}.|消費トークン数は{t} {c} 冊分に相当します。|사용한 토큰은 {t} 약 {c}권 분량입니다.|Has usado ~{c}× los tokens de {t}.|Vous avez utilisé ~{c}× les tokens de {t}.|Verbraucht: ~{c}× die Token von {t}.
预计 {e}后耗尽|預計 {e}後耗盡|Est. empty in {e}|約{e}で枯渇予測|약 {e} 후 소진|Se agota en ~{e}|Vide dans ~{e}|Leer in ~{e}
{e}后重置 · 预计结余 {p}%|{e}後重設 · 預計結餘 {p}%|Resets in {e} · Est. {p}% left|{e}後に更新 · 予測残 {p}%|{e} 후 초기화 · 예상 잔여 {p}%|Reinicio en {e} · Est. {p}%|Reset dans {e} · Est. {p}%|Reset in {e} · Ca. {p}%
模型配额|模型配額|Quota Pool|クォータ|할당량 풀|Cuota|Quota|Kontingent
即将刷新|即將重設|Refreshing|間もなく更新|곧 초기화|Actualizando|Actualisation|Aktualisiert
提前耗尽|提前耗盡|Depleting early|早期枯渇予測|조기 소진 예상|Se agota pronto|Épuisement rapide|Bald erschöpft
配速偏紧|配速偏緊|Burning fast|消費やや速め|소모 빠름|Consumo rápido|Conso rapide|Hoher Verbrauch
配额充裕|配額充裕|On track|ペース良好|정상 페이스|En rango|Dans les temps|Im Plan
待命充裕|待命充裕|Standby|待機中|대기 중|En espera|En veille|Bereit`.split('\n').map((s) => s.split('|'));
  const t8 = (i, l) => pick8(L8_T[i], l);

  // ── v0.9.1 Quota Pools, Argon Weekly Allowance & Linear Depletion Forecast ──
  const Q_AR = /argon|wtu/i, Q_CL = /claude|anthropic|gpt|openai/i, Q_GM = /gemini|google/i;
  const qKindOf = (s, fb) => (!fb && Q_AR.test(s) ? 'gemini-argon' : Q_CL.test(s) ? 'claude' : Q_GM.test(s) ? 'gemini' : fb && Q_AR.test(s) ? 'gemini-argon' : '');
  const quotaGroupKind = (g) => (!isObj(g) ? 'other' : qKindOf([g.id, g.groupId, g.name, g.label, g.displayName, g.windows?.['5h']?.id || g.fiveHour?.id, g.windows?.weekly?.id || g.weekly?.id].join(' ')) || (g.description && qKindOf(g.description, 1)) || 'other');
  const Q_KIND_LBL = { 'gemini-argon': 'Gemini (Argon)', claude: 'Claude / GPT', gemini: 'Gemini' };
  const quotaRemaining = (b) => {
    if (!isObj(b) || b.available === false || b.disabled === true) return null;
    if (b.expired === true) return 1;
    const r = numOr(b.remaining ?? b.remainingFraction), n = typeof r === 'number' ? r : typeof r === 'string' && r.trim() ? Number(r) : NaN;
    return fin(n) ? Math.max(0, Math.min(1, n)) : null;
  };
  const quotaWindows = (g) => (isObj(g) ? [['5h', g.windows?.['5h'] || g.fiveHour], ['weekly', g.windows?.weekly || g.weekly]].filter(([, b]) => b && quotaRemaining(b) !== null) : []);
  const ETA_U = '天|小时|分|分钟|,天|小時|分|分鐘|,d|h|m|m| ,日|時間|分|分|,일|시간|분|분| ,d|h|m|m| ,j|h|m|m| ,T|Std|m|m| '.split(',');
  const fmtEtaSec = (s, l) => {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), u = pick8(ETA_U, l).split('|');
    return d > 0 ? `${d}${u[0]}${u[4]}${h}${u[1]}` : h > 0 ? `${h}${u[1]}${u[4]}${m}${u[2]}` : `${Math.max(1, m)}${u[3]}`;
  };
  const shortEta = (ms, l) => { l = resolveLang(l); const v = numOr(ms); return v > 0 && fin(v) ? fmtEtaSec(Math.max(1, Math.round(v / 1000)), l) : t8(4, l); };
  const quotaForecast = (bucket, windowKey, nowMs = Date.now()) => {
    const rem = quotaRemaining(bucket);
    if (rem === null) return null;
    const now = numOr(nowMs), spanMs = windowKey === 'weekly' ? 6048e5 : 18e6, r0 = numOr(bucket?.resetAt ?? bucket?.resetTime);
    const resetMs = typeof r0 === 'number' ? (r0 > 1e11 ? r0 : r0 * 1000) : (tsToMs(r0) || NaN);
    const mk = (endRemaining, forecastDrop, willExhaust, exhaustInMs, paceRatio, status, resetAtMs, resetInMs) => ({ window: windowKey, remaining: rem, endRemaining, forecastDrop, willExhaust, exhaustInMs, paceRatio, status, resetAtMs, resetInMs });
    if (!fin(resetMs) || resetMs <= now) return mk(rem, 0, false, null, 0, rem < 1 ? 'ok' : 'idle', fin(resetMs) ? resetMs : null, 0);
    const leftMs = Math.max(0, Math.min(spanMs, resetMs - now)), elapsedMs = Math.max(0, spanMs - leftMs), used = Math.max(0, 1 - rem);
    if (used < 0.005 || elapsedMs < 18e4) return mk(rem, 0, rem <= 0.005, rem <= 0.005 ? 0 : null, 0, rem <= 0.005 ? 'exhaust' : 'idle', resetMs, leftMs);
    const burn = used / Math.max(elapsedMs, windowKey === 'weekly' ? 72e5 : 9e5), endRem = Math.max(0, Math.min(rem, rem - burn * leftMs));
    const ideal = spanMs > 0 ? elapsedMs / spanMs : 0, pace = ideal > 0.02 ? used / ideal : used / 0.02, toZero = burn > 0 ? rem / burn : Infinity;
    const exh = rem <= 0.01 || (toZero < leftMs * 0.95 && used >= 0.06);
    return mk(endRem, Math.max(0, rem - endRem), exh, fin(toZero) && exh ? Math.max(0, Math.round(toZero)) : null, +pace.toFixed(2), exh ? 'exhaust' : pace > 1.18 && used >= 0.05 ? 'tight' : used < 0.01 ? 'idle' : 'ok', resetMs, leftMs);
  };
  const durSec = (d) => (!d ? 0 : typeof d === 'object' ? toNum(d.seconds) + toNum(d.nanos) / 1e9 : toNum(d));
  const tsSec = (ts) => (!ts ? 0 : typeof ts === 'string' ? (fin(Date.parse(ts)) ? Date.parse(ts) / 1000 : toNum(ts)) : durSec(ts));
  const Q_IDX = { exhaust: 5, tight: 6, ok: 7, idle: 8 };

  return {
    HOME_HEAT_WEEKS: 26, HOME_HEAT_RAMP: [8, 28, 52, 76, 100], HOME_HEAT_STEPS: 5, HOME_CHART_DAYS: 30, HOME_MODEL_ROWS: 6, HOME_RANGES, HOME_BOOKS,
    resolveLang, homeBookTitle, homeDayKey, homeRangeStart, formatHomeCount, formatHomeHour,
    isSubagentSummary, extractWorkspaceId, homeHeatGrid, quotaGroupKind, quotaRemaining, quotaWindows, shortEta, quotaForecast, durSec, tsSec,
    analyzeTrajectoryForUsage: (trajObj, summaryObj, cascadeId) => {
      const t = trajObj?.response?.trajectory || trajObj?.trajectory || trajObj || {}, steps = Array.isArray(t.steps) ? t.steps : [], gmList = Array.isArray(t.generatorMetadata) ? t.generatorMetadata : [], stepTime = new Map();
      for (let i = 0; i < steps.length; i++) { const ms = tsToMs(steps[i]?.metadata?.createdAt || steps[i]?.createdAt); if (ms > 0) stepTime.set(i, ms); }
      const createdMs = tsToMs(summaryObj?.createdTime) || tsToMs(t?.metadata?.createdAt) || 0, lastModMs = tsToMs(summaryObj?.lastModifiedTime) || 0, fallbackMs = lastModMs || createdMs || 0;
      const totalStepSpan = Math.max(1, toNum(summaryObj?.stepCount ?? trajObj?.numTotalSteps ?? steps.length ?? 1)), days = {};
      let calls = 0;
      for (const gm of gmList) {
        const val = gm?.metadata?.value || gm?.chatModel, u = val && (val.usage || val.retryInfos?.[val.retryInfos.length - 1]?.usage || gm?.usage);
        if (!u) continue;
        const i0 = toNum(u.inputTokens), cr = toNum(u.cacheReadTokens), cw = toNum(u.cacheWriteTokens), o0 = toNum(u.outputTokens), total = i0 + cr + cw + o0;
        if (total <= 0 && !i0 && !o0) continue;
        calls += 1;
        const sIndices = Array.isArray(gm.stepIndices) ? gm.stepIndices : [];
        let ts = 0;
        for (const idx of sIndices) if ((ts = stepTime.get(numOr(idx)) || 0)) break;
        if (!ts) {
          const cm = tsToMs(val?.chatStartMetadata?.createdAt);
          ts = cm > 0 ? cm : !steps.length && createdMs > 0 && lastModMs > createdMs && sIndices.length > 0 ? Math.round(createdMs + Math.min(1, Math.max(0, toNum(sIndices[0]) / totalStepSpan)) * (lastModMs - createdMs)) : fallbackMs;
        }
        if (!ts) continue;
        const d = new Date(ts), day = days[homeDayKey(d)] ||= mkDay(), mod = day.models[cleanModelName(val)] ||= mkMod();
        for (const o of [day, mod]) { o.calls += 1; o.input += i0; o.output += o0; o.cacheRead += cr; o.cacheWrite += cw; o.total += total; }
        day.hours[d.getHours()] = (day.hours[d.getHours()] || 0) + 1;
      }
      return {
        cascadeId: String(cascadeId || t.cascadeId || ''),
        stepCount: Math.max(toNum(summaryObj?.stepCount), toNum(trajObj?.numTotalSteps), steps.length),
        lastModifiedSec: toNum(summaryObj?.lastModifiedSec) || toNum(summaryObj?.lastModifiedTime?.seconds) || (lastModMs > 0 ? Math.floor(lastModMs / 1000) : 0),
        gmCount: toNum(trajObj?.numTotalGeneratorMetadata ?? gmList.length),
        subagent: isSubagentSummary(summaryObj, cascadeId), workspace: extractWorkspaceId(summaryObj, t), parentId: extractParentConversationId(summaryObj, t, cascadeId), calls, days,
      };
    },
    mergeUsageRecordDelta: (baseRec, deltaRec, nextMeta = {}) => {
      if (!baseRec?.days) return deltaRec;
      const days = {};
      for (const src of [baseRec.days, deltaRec?.days]) {
        for (const dk in src || {}) {
          const dd = src[dk];
          if (!dd) continue;
          const dst = days[dk] ||= mkDay();
          for (const k of M_KEYS) dst[k] += toNum(dd[k]);
          addHrs(dst.hours, dd.hours);
          for (const mk in dd.models || {}) if (dd.models[mk]) { const dm = dst.models[mk] ||= mkMod(); for (const k of M_KEYS) dm[k] += toNum(dd.models[mk][k]); }
        }
      }
      const cid = String(nextMeta.cascadeId ?? deltaRec?.cascadeId ?? baseRec.cascadeId ?? '');
      const p = String(nextMeta.parentId ?? deltaRec?.parentId ?? baseRec.parentId ?? '').trim(), r = String(nextMeta.rootId ?? deltaRec?.rootId ?? baseRec.rootId ?? '').trim();
      const sp = eqId(p, cid) || (!p && eqId(r, cid)), bp = eqId(baseRec.parentId, cid) || (!baseRec.parentId && eqId(baseRec.rootId || baseRec.rootConversationId, cid));
      return {
        cascadeId: cid, stepCount: toNum(nextMeta.stepCount ?? deltaRec?.stepCount ?? baseRec.stepCount ?? 0),
        lastModifiedSec: toNum(nextMeta.lastModifiedSec ?? deltaRec?.lastModifiedSec ?? baseRec.lastModifiedSec ?? 0),
        gmCount: toNum(nextMeta.gmCount ?? deltaRec?.gmCount ?? baseRec.gmCount ?? 0),
        subagent: sp ? false : Boolean(nextMeta.subagent ?? deltaRec?.subagent ?? (bp ? false : baseRec.subagent)),
        workspace: String(nextMeta.workspace ?? deltaRec?.workspace ?? baseRec.workspace ?? ''), parentId: sp ? '' : p, calls: toNum(baseRec.calls) + toNum(deltaRec?.calls), days,
      };
    },
    aggregateUsageRollup: (records, rangeId, bookPick, zh, nowDate, options = {}) => {
      const list = Array.isArray(records) ? records : [], rangeObj = HOME_RANGES.find((r) => r.id === rangeId) || HOME_RANGES[0], start = homeRangeStart(rangeObj.days, nowDate);
      const inRange = (d) => start === null || d >= start, wsFilter = typeof options?.workspace === 'string' && options.workspace && options.workspace !== 'all' ? options.workspace : '', incArch = options?.includeArchived !== false;
      const byId = new Map();
      for (const r of list) if (r?.cascadeId) byId.set(r.cascadeId, r);
      const walkRec = (rec, fn) => { for (let c = rec, h = 0; c && h < 5; h++) { const v = fn(c); if (v) return v; if (!c.parentId || eqId(c.parentId, c.cascadeId)) break; c = byId.get(c.parentId); } return ''; };

      let totalTokens = 0, mainTokens = 0, subagentTokens = 0, totalCalls = 0, totalInput = 0, totalCacheRead = 0, hasArch = false;
      const cc = [0, 0, 0, 0], sets = [new Set(), new Set(), new Set(), new Set()], activeDaySet = new Set();
      const hourCounts = new Array(24).fill(0), modelTotals = {}, allDayTotals = {}, allDayModels = {}, workspaceMap = {};

      for (let i = 0; i < list.length; i++) {
        const rec = list[i];
        if (!rec?.days) continue;
        const rid = rec.cascadeId || String(i), isCold = !!rec._cold, coldN = isCold ? Math.max(1, toNum(rec._sc || 1)) : 1;
        const bump = (idx) => (isCold ? (cc[idx] += coldN) : sets[idx].add(rid));
        const isSub = !!(rec.subagent && !eqId(rec.parentId, rec.cascadeId) && (rec.parentId || !eqId(rec.rootId || rec.rootConversationId, rec.cascadeId)));
        const isArch = !!walkRec(rec, (c) => c.archived);
        if (!isSub && isArch) hasArch = true;
        const wsId = String(walkRec(rec, (c) => c.workspace) || ''), dayKeys = Object.keys(rec.days), matchWs = !wsFilter || wsId === wsFilter;
        if (!isSub && isArch && matchWs && dayKeys.some((dk) => inRange(dk) && (toNum(rec.days[dk]?.total) > 0 || toNum(rec.days[dk]?.calls) > 0))) bump(2);
        if (!incArch && isArch) continue;

        const wsEntry = wsId ? (workspaceMap[wsId] ||= { id: wsId, tokens: 0, s: new Set(), c: 0 }) : null;
        let hitSes = false, hitWs = false;
        const cMod = isCold && !isSub ? new Set() : null;
        for (const dk of dayKeys) {
          const day = rec.days[dk];
          if (!day) continue;
          const dTotal = toNum(day.total), dCalls = toNum(day.calls), okRange = inRange(dk);
          if (wsEntry && okRange) { wsEntry.tokens += dTotal; if (!isSub && (dTotal > 0 || dCalls > 0)) isCold ? (!hitWs && (wsEntry.c += coldN, hitWs = true)) : wsEntry.s.add(rid); }
          if (!matchWs) continue;
          allDayTotals[dk] = (allDayTotals[dk] || 0) + dTotal;
          if (day.models) { const dm = allDayModels[dk] ||= {}; for (const mId in day.models) dm[mId] = (dm[mId] || 0) + toNum(day.models[mId].total); }
          if (!okRange) continue;
          if (dTotal > 0 || dCalls > 0) { if (dk !== '1970-01-01') activeDaySet.add(dk); if (!hitSes) { hitSes = true; if (isSub) bump(3); else { bump(0); if (!isArch) bump(1); } } }
          totalTokens += dTotal;
          if (isSub) subagentTokens += dTotal; else mainTokens += dTotal;
          totalCalls += dCalls;
          const dCR = toNum(day.cacheRead);
          totalInput += toNum(day.input) + dCR + toNum(day.cacheWrite);
          totalCacheRead += dCR;
          addHrs(hourCounts, day.hours);
          for (const mId in day.models || {}) {
            const mData = day.models[mId], entry = modelTotals[mId] ||= { id: mId, ...mkMod(), tokens: 0, subagentTokens: 0, s: new Set(), c: 0 }, mTok = toNum(mData.total);
            for (const k of M_KEYS) if (k !== 'total') entry[k] += toNum(mData[k]);
            entry.tokens += mTok;
            if (isSub) entry.subagentTokens += mTok;
            else if (cMod) { if (!cMod.has(mId)) { cMod.add(mId); entry.c += coldN; } }
            else entry.s.add(rid);
          }
        }
      }

      let bestH = 0, hSum = 0;
      for (let h = 0; h < 24; h++) { hSum += hourCounts[h]; if (hourCounts[h] > hourCounts[bestH]) bestH = h; }
      const models = Object.values(modelTotals).map(({ s, c, ...m }) => { const inp = m.input + m.cacheRead + m.cacheWrite; return { ...m, cacheHitRate: inp > 0 ? m.cacheRead / inp : null, sessions: s.size + c }; }).sort((a, b) => b.tokens - a.tokens || b.calls - a.calls || a.id.localeCompare(b.id));
      const workspaces = Object.values(workspaceMap).map((w) => ({ id: w.id, tokens: w.tokens, sessions: w.s.size + w.c })).filter((w) => w.tokens > 0 || w.sessions > 0).sort((a, b) => b.tokens - a.tokens || a.id.localeCompare(b.id));

      let funBook = null;
      if (totalTokens > 0) {
        const pick = typeof bookPick === 'number' && fin(bookPick) ? Math.max(0, Math.min(0.999999, bookPick)) : 0.07;
        let idx = Math.min(HOME_BOOKS.length - 1, Math.floor(pick * HOME_BOOKS.length));
        while (idx >= 0 && totalTokens < HOME_BOOKS[idx].tokens) idx -= 1;
        if (idx >= 0) { const b = HOME_BOOKS[idx], l = resolveLang(zh); funBook = t8(0, l).replace('{c}', formatHomeCount(Math.max(1, Math.round(totalTokens / b.tokens)))).replace('{t}', homeBookTitle(b, l)); }
      }
      const chartStart = homeRangeStart(rangeObj.days > 0 && rangeObj.days < 30 ? rangeObj.days : 30, nowDate);
      return {
        sessions: sets[0].size + cc[0], activeSessions: sets[1].size + cc[1], archivedSessions: sets[2].size + cc[2], hasArchived: hasArch, subagentSessions: sets[3].size + cc[3],
        calls: totalCalls, tokens: totalTokens, mainTokens, subagentTokens, totalInput, cacheReadTokens: totalCacheRead,
        cacheHitRate: totalInput > 0 ? totalCacheRead / totalInput : null, activeDays: activeDaySet.size,
        peakHour: hSum > 0 ? formatHomeHour(bestH, zh) : null, model: models[0]?.id || null,
        grid: homeHeatGrid(allDayTotals, nowDate), funBook, models,
        modelDays: Object.keys(allDayModels).filter((dk) => dk >= chartStart).sort().map((dk) => ({ date: dk, models: allDayModels[dk] })),
        workspaces,
      };
    },
    homeRangeLabel: (r, l) => ((r = typeof r === 'string' ? HOME_RANGES.find((x) => x.id === r) || HOME_RANGES[0] : r) ? (r.labels && (r.labels[resolveLang(l)] ?? r.labels.en)) || r.labelEn || '' : ''),
    formatCompactTokens: (c) => { const v = toNum(c); for (const [b, u] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'k']]) { const s = Math.round((v / b) * 10) / 10; if (s >= 1) return s + u; } return String(Math.round(v)); },
    homeShortDateFormat: (l) => new Intl.DateTimeFormat(pick8('zh-CN,zh-TW,en-US,ja-JP,ko-KR,es-ES,fr-FR,de-DE,tr-TR'.split(','), l), { month: 'short', day: 'numeric' }),
    homeShortDate: (f, d) => { const p = String(d || '').split('-'); return p.length === 3 ? f.format(new Date(+p[0], +p[1] - 1, +p[2])) : String(d || ''); },
    quotaGroupLabel: (g, l) => Q_KIND_LBL[quotaGroupKind(g)] || String(g?.name || g?.id || '').trim() || t8(3, l),
    chooseQuotaGroup: (groups, models, sid) => {
      const list = Array.isArray(groups) ? groups.filter(isObj) : [];
      if (!list.length) return null;
      if (sid) { const hit = list.find((g) => g.id === sid || g.name === sid); if (hit) return hit; }
      const byK = (k) => list.find((g) => quotaGroupKind(g) === k), ms = (Array.isArray(models) ? models.join(' ') : String(models || '')).toLowerCase();
      return (/argon/.test(ms) ? byK('gemini-argon') || byK('gemini') : /claude|anthropic|sonnet|opus|haiku|gpt|openai|o1|o3|o4/.test(ms) ? byK('claude') : /gemini|carbon|hydrogen|pro|flash/.test(ms) ? byK('gemini') || byK('gemini-argon') : null) || list.find((g) => quotaWindows(g).length > 0) || list[0];
    },
    groupQuotaPace: (group, langOrZh, nowMs = Date.now()) => {
      const l = resolveLang(langOrZh), forecasts = quotaWindows(group).map(([wk, b]) => quotaForecast(b, wk, nowMs)).filter(Boolean), rank = { exhaust: 3, tight: 2, ok: 1, idle: 0 };
      let primary = null;
      for (const f of forecasts) if (!primary || (rank[f.status] ?? 0) > (rank[primary.status] ?? 0)) primary = f;
      const status = primary ? primary.status : 'idle';
      const det = !primary ? '' : primary.willExhaust && primary.exhaustInMs !== null ? t8(1, l).replace('{e}', shortEta(primary.exhaustInMs, l)) : primary.resetInMs > 0 ? t8(2, l).replace('{e}', shortEta(primary.resetInMs, l)).replace('{p}', String(Math.round(primary.endRemaining * 100))) : '';
      return { status, label: t8(Q_IDX[status] ?? 8, l), detail: det, primary, forecasts };
    },
    axisMax: (peak) => {
      const p = numOr(peak);
      if (!(p > 0)) return 0;
      const m = 10 ** Math.floor(Math.log10(p)), s = p / m;
      return (s <= 1 ? 1 : s <= 2 ? 2 : s <= 2.5 ? 2.5 : s <= 5 ? 5 : 10) * m;
    },
    homeChartTicks: (widths, axisW, gap = 8, colGap = 2) => {
      const n = widths.length, col = n && axisW > 0 ? (axisW - colGap * (n - 1)) / n : 0;
      if (!(col > 0)) return [];
      const w0 = Math.max(0, ...widths), need = w0 + gap + Math.max(0, (w0 - col) / 2);
      let step = 1;
      while (step < n && step * (col + colGap) < need) step += 1;
      const boxes = [], kept = [];
      for (let i = n - 1; i >= 0; i -= step) boxes.unshift({ index: i, left: Math.min(Math.max(i * (col + colGap) + (col - widths[i]) / 2, 0), Math.max(axisW - widths[i], 0)) });
      for (let i = boxes.length - 1; i >= 0; i--) if (!kept[0] || boxes[i].left + widths[boxes[i].index] + gap <= kept[0].left) kept.unshift(boxes[i]);
      return kept;
    },
    createHomeModelColours: () => {
      const assigned = new Map();
      return (ids) => {
        const out = {};
        for (const id of [...new Set(ids)].sort()) {
          if (assigned.has(id)) { out[id] = assigned.get(id); continue; }
          const used = new Set(assigned.values());
          let h = 2166136261;
          for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
          let c = (h >>> 0) % 10;
          while (used.size < 10 && used.has(c)) c = (c + 1) % 10;
          assigned.set(id, c); out[id] = c;
        }
        return out;
      };
    },
    fmtK: (n) => { const v = toNum(n); return v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'K' : String(Math.round(v)); },
    fmtInt: (n) => toNum(n).toLocaleString(),
    fmtPct: (p, d = 1) => toNum(p).toFixed(d) + '%',
    fmtSec: (s) => { const v = toNum(s); return v <= 0 ? '—' : v < 1 ? Math.round(v * 1000) + 'ms' : v.toFixed(1) + 's'; },
    fmtResetTime: (ts, l, nowS) => { const n0 = numOr(nowS), sec = (isObj(ts) ? tsSec(ts) : toNum(ts)) - (typeof n0 === 'number' ? n0 : Date.now() / 1000); return sec <= 0 ? t8(4, l) : fmtEtaSec(sec, resolveLang(l)); },
  };
});
