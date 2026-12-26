/**
 * 《蛊真人 V6.0.1》双模式冷白状态栏模块 (inline-hud.mjs)
 * - 彻底取代已删除的 V5.5 旧前端，100% V6 冷银白 + 磨砂白瓷 + 墨黑 + 信号正红高定体系
 * - 支持两种模式一键自由切换并自动记忆（localStorage: gzr-v6:hud-mode）：
 *   1) inline（楼内展开状态栏）：紧跟在每条聊天正文下方，5 分页 + 快捷行动 + C1 情报迷雾完整可操作
 *   2) overlay（F1 单行轻壳 + 全屏大命簿）：聊天区极简单行胶囊，点击直唤挂载在顶层酒馆窗口的 panel.mjs
 * - 严格遵守 DESIGN.md：跨 iframe 顶层挂载、安全 DOM（零未消毒拼接）、响应桌面与手机双屏
 */
import { createKbModal, resolveTopWindow, ensureStylesheetInDoc } from './lib/kb-modal.mjs';
import { resolveCharacterPortrait, resolveFangYuanStagePortrait } from './lib/portraits.mjs';

const MODE_KEY = 'gzr-v6:hud-mode';
const BHT_EARLY_KEY = 'gzr-v7:bht-early-unlock';
const PALETTE_KEY = 'gzr-v7:palette';
const VERSION = '7.2.1';
const QUICK_ACTIONS = [
  ['探查四周', '我放缓脚步，暗中运转侦查手段，将四周地形、气息与暗处蛊虫痕迹逐一纳入视野。'],
  ['打坐回元', '我寻一处僻静所在盘膝入定，温养空窍窍壁，缓慢恢复损耗的真元。'],
  ['查验喂蛊', '我沉入心神逐一检查空窍内诸蛊的饱食与休眠状态，按序投喂食料安抚蛊性。'],
  ['推演杀招', '我调动空窍内核心蛊虫反复试验衔接节奏，打磨杀招细节与真元耗损。'],
  ['打探风声', '我不动声色地在坊市与茶肆间游走，旁敲侧击打探各方势力与近期变故。'],
];

function present(v) { return v !== undefined && v !== null && v !== ''; }
function fmt(v, fb = '—') {
  if (!present(v)) return fb;
  if (typeof v === 'object') { try { return JSON.stringify(v); } catch (_) { return String(v); } }
  return String(v);
}
function records(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [];
  return Object.keys(obj).filter((k) => k !== '$meta').map((key) => ({ key, value: obj[key] }));
}
function parseDaoCount(val) {
  const s = String(val || '').replace(/,/g, '');
  const mWan = s.match(/(\d+(?:\.\d+)?)\s*万/);
  if (mWan) return Math.round(parseFloat(mWan[1]) * 10000);
  const mQian = s.match(/(\d+(?:\.\d+)?)\s*千/);
  if (mQian) return Math.round(parseFloat(mQian[1]) * 1000);
  const mNum = s.match(/(\d+(?:\.\d+)?)/);
  return mNum ? Math.round(parseFloat(mNum[1])) : 0;
}
function daoToCells(count, total = 16) {
  if (count <= 0) return 1;
  const ratio = Math.log10(Math.max(10, count)) / Math.log10(100000);
  return Math.max(1, Math.min(total, Math.round(ratio * total)));
}
function parseEssencePct(str) {
  const s = String(str || '');
  const m = s.match(/(\d+(?:\.\d+)?)\s*%/);
  if (m) return Math.max(0, Math.min(100, parseFloat(m[1])));
  const map = { '十成': 100, '九成': 90, '八成': 80, '七成': 70, '六成': 60, '五成': 50, '四成': 40, '三成': 30, '两成': 20, '二成': 20, '一成': 10, '见底': 4, '枯竭': 0 };
  for (const [k, v] of Object.entries(map)) { if (s.includes(k)) return v; }
  return 78;
}
function extractVoiceText(voice) {
  if (!voice) return '';
  if (typeof voice === 'string') return voice.trim();
  if (typeof voice === 'object') return [voice.未言之语, voice.所思所图, voice.对玩家, voice.当前情绪].filter(present).join(' · ').trim();
  return String(voice);
}
function bugStatusTone(status) {
  const s = String(status || '活跃');
  if (/休眠|沉眠|蛰伏|封印/.test(s)) return 'is-dormant';
  if (/虚弱|饥饿|受损|破损|狂乱|濒死|反噬/.test(s)) return 'is-red';
  return '';
}
function isImmortalState(sd) {
  const cult = (sd && sd.修为) || {};
  const ap = (sd && sd.窍藏) || {};
  if (/[六七八九]转/.test(String(cult.境界 || ''))) return true;
  if (/蛊仙|仙僵|尊者|至尊仙体/.test(String(cult.生命层次 || ''))) return true;
  if (/仙窍|福地|洞天/.test(String(ap.类型 || '') + String(ap.品阶 || ''))) return true;
  if (present(ap.名称) || present(ap.地灵) || present(ap.光阴流速) || present(ap.下次灾劫) || present(ap.天地二气)) return true;
  if (records(ap.福地产出).length > 0 || records(ap.仙蛊屋).length > 0) return true;
  return false;
}
function isPreFyEra(sd) {
  const st = (sd && sd.剧情阶段) || {};
  const stage = String(st.当前阶段 || '');
  const era = String(st.纪年 || '');
  return /^00[_·\s]|沙盒自定义纪元/.test(stage) || /出生前|降世前|太古|远古|上古|中古|近古|三王时代/.test(era);
}
function isTreasureUnlocked(sd, topWin) {
  if (isImmortalState(sd)) return true;
  try { return topWin.localStorage.getItem(BHT_EARLY_KEY) === '1'; } catch (_) { return false; }
}
function isHaloActive(sd) {
  const h = sd && sd.系统 && sd.系统.智慧光晕;
  return Boolean(h && (h.启用 === true || h.启用 === 'true' || h.启用 === '开启'));
}
function isHeavensWillActive(sd) {
  const hw = sd && sd.系统 && sd.系统.天意纠偏;
  return Boolean(hw && (hw.启用 === true || hw.启用 === 'true' || hw.启用 === '开启'));
}

export function mountInlineHud({
  container,
  baseUrl = './',
  data = null,
  messageId = null,
  isLatest = true,
  defaultMode = null,
  onOpenOverlay = null,
} = {}) {
  if (!container) throw new Error('mountInlineHud requires container');
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const topWin = resolveTopWindow();
  ensureStylesheetInDoc(base, document);
  ensureStylesheetInDoc(base, topWin.document);

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function readSavedMode() {
    if (defaultMode === 'inline' || defaultMode === 'overlay') return defaultMode;
    try {
      const m = topWin.localStorage.getItem(MODE_KEY);
      if (m === 'inline' || m === 'overlay') return m;
    } catch (_) {}
    return topWin.innerWidth <= 560 ? 'inline' : 'inline';
  }
  function saveMode(m) {
    try { topWin.localStorage.setItem(MODE_KEY, m); } catch (_) {}
    try { topWin.dispatchEvent(new topWin.CustomEvent('gz-v6-hud-mode', { detail: m })); } catch (_) {}
  }

  let curData = data || {};
  let curMode = readSavedMode();
  let activeTab = 'overview';
  let toastTimer = 0;

  const root = el('div', 'gz-v6-root');
  function syncPaletteAttr(explicitPal = null) {
    let raw = explicitPal;
    if (!raw) {
      try { raw = topWin.localStorage.getItem(PALETTE_KEY); } catch (_) {}
    }
    const p = typeof raw === 'string' ? raw : (raw && raw.palette);
    const valid = (p === 'mist-forest' || p === 'obsidian-green') ? p : 'porcelain-red';
    root.setAttribute('data-gz-palette', valid);
    try { document.documentElement.setAttribute('data-gz-palette', valid); } catch (_) {}
    try { topWin.document.documentElement.setAttribute('data-gz-palette', valid); } catch (_) {}
  }
  syncPaletteAttr();
  const toastEl = el('div', 'gz-toast');
  function toast(msg, bad = false) {
    toastEl.textContent = String(msg);
    toastEl.className = 'gz-toast is-show' + (bad ? ' is-bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2600);
  }

  function sendToHostInput(text) {
    const ta = topWin.document.getElementById('send_textarea');
    if (!ta) { toast('未检测到酒馆输入框，已记录指令'); return; }
    ta.value = (ta.value ? ta.value + '\n' : '') + text;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.focus();
    toast('已填入酒馆输入框');
  }

  async function ensureTopPanel() {
    if (topWin.__GZ_V6_PANEL__ && typeof topWin.__GZ_V6_PANEL__.open === 'function') {
      return topWin.__GZ_V6_PANEL__;
    }
    if (typeof topWin.__GZ_V6_LOAD_PANEL__ === 'function') {
      const p = await topWin.__GZ_V6_LOAD_PANEL__();
      if (p) return p;
    }
    const mod = await Promise.race([
      import(base + 'panel.mjs'),
      new Promise((_, rej) => setTimeout(() => rej(new Error('panel_timeout')), 8000)),
    ]);
    if (!mod || typeof mod.mountPanel !== 'function') throw new Error('invalid_panel_module');
    return mod.mountPanel({ baseUrl: base, targetWindow: topWin });
  }

  async function openOverlay(tab = 'overview', triggerEl = null, charId = null, extra = null) {
    if (typeof onOpenOverlay === 'function') {
      onOpenOverlay(tab, { messageId, data: curData, isLatest, triggerEl, charId, ...(extra || {}) });
      return;
    }
    try {
      const p = await ensureTopPanel();
      p.open(tab, { messageId, data: curData, isLatest, triggerEl, charId, ...(extra || {}) });
    } catch (err) {
      if (tab === 'kb') {
        const fallbackKb = createKbModal({ baseUrl: base, useTopWindow: true });
        fallbackKb.open('chars', triggerEl, charId);
      } else {
        curMode = 'inline';
        saveMode('inline');
        render();
        toast('全屏大面板拉取超时，已自动切至楼内冷白状态栏。', true);
      }
      console.warn('[GZR inline-hud openOverlay]', err);
    }
  }

  // ── 渲染模式 A：极简 F1 单行轻壳（配外置全屏大面板） ──
  function renderCompactShell() {
    const sd = curData || {};
    const id = sd.身份 || {}, cult = sd.修为 || {}, place = sd.时间地点 || {};
    const pct = parseEssencePct(cult.真元余量);

    const bar = el('div');
    bar.style.maxWidth = '760px';
    bar.style.margin = '6px auto';
    bar.style.padding = '7px 10px 7px 16px';
    bar.style.borderRadius = '999px';
    bar.style.background = 'var(--gz-glass-strong)';
    bar.style.color = 'var(--gz-ink)';
    bar.style.border = '1px solid var(--gz-line)';
    bar.style.boxShadow = 'var(--gz-shadow-card)';
    bar.style.display = 'flex';
    bar.style.alignItems = 'center';
    bar.style.justifyContent = 'space-between';
    bar.style.gap = '10px';
    bar.style.flexWrap = 'wrap';

    const left = el('div');
    left.style.display = 'flex'; left.style.alignItems = 'center'; left.style.gap = '10px'; left.style.minWidth = '0'; left.style.flexWrap = 'wrap';
    left.appendChild(el('span', 'gz-red-dot'));
    const who = el('strong', '', `${id.姓名 || '未建档'} · ${sd.线路 || '—'}`);
    who.style.fontSize = '13px';
    left.appendChild(who);
    left.appendChild(el('span', 'gz-sub', [cult.境界 || '—', cult.小境界].filter(present).join('·')));

    const meter = el('span');
    meter.title = '真元余量：' + fmt(cult.真元余量, pct + '%');
    meter.style.display = 'inline-block'; meter.style.width = '58px'; meter.style.height = '6px';
    meter.style.borderRadius = '99px'; meter.style.background = 'var(--gz-silver)'; meter.style.overflow = 'hidden';
    const fill = el('i');
    fill.style.display = 'block'; fill.style.height = '100%'; fill.style.width = pct + '%'; fill.style.background = 'var(--gz-accent)';
    meter.appendChild(fill);
    left.appendChild(meter);
    left.appendChild(el('span', 'gz-sub', [place.所在区域, place.当前地点].filter(present).join('·') || '—'));

    const right = el('div');
    right.style.display = 'flex'; right.style.alignItems = 'center'; right.style.gap = '6px'; right.style.flexWrap = 'wrap';
    if (isTreasureUnlocked(sd, topWin)) {
      const bBht = el('button', 'gz-btn is-gold', '宝黄天'); bBht.type = 'button'; bBht.style.minHeight = '30px';
      bBht.addEventListener('click', (e) => openOverlay('treasure', e.currentTarget));
      right.appendChild(bBht);
    }
    const bCtrl = el('button', 'gz-btn', isHaloActive(sd) ? '控制 · 光晕开' : '控制'); bCtrl.type = 'button'; bCtrl.style.minHeight = '30px';
    bCtrl.addEventListener('click', (e) => openOverlay('control', e.currentTarget));
    const bKb = el('button', 'gz-btn', '知识库'); bKb.type = 'button'; bKb.style.minHeight = '30px';
    bKb.addEventListener('click', (e) => openOverlay('kb', e.currentTarget));
    const bSw = el('button', 'gz-btn', '切楼内状态栏'); bSw.type = 'button'; bSw.style.minHeight = '30px';
    bSw.addEventListener('click', () => { curMode = 'inline'; saveMode('inline'); render(); });
    const bBig = el('button', 'gz-btn is-red', '展开大命簿 ⤢'); bBig.type = 'button'; bBig.style.minHeight = '30px';
    bBig.addEventListener('click', (e) => openOverlay('overview', e.currentTarget));
    right.appendChild(bCtrl); right.appendChild(bKb); right.appendChild(bSw); right.appendChild(bBig);

    bar.appendChild(left);
    bar.appendChild(right);
    return bar;
  }

  // ── 渲染模式 B：跟在聊天后面的冷白高定展开状态栏 ──
  function renderInlineCard() {
    const sd = curData || {};
    const id = sd.身份 || {}, cult = sd.修为 || {}, stage = sd.剧情阶段 || {}, place = sd.时间地点 || {}, res = sd.资源 || {}, ap = sd.窍藏 || {};
    const gus = records(sd.持有蛊虫), kms = records(sd.杀招), rels = records(sd.关键关系), clones = records(sd.分身);
    const pct = parseEssencePct(cult.真元余量);

    function makeSmallAvatar(portrait, displayName, noteText = '') {
      const box = el('div', 'gz-rel-avatar is-sm' + (portrait ? ' has-img' : ' is-blank'));
      if (portrait && portrait.src) {
        const im = el('img');
        im.src = portrait.src;
        im.alt = displayName + '立绘';
        im.loading = 'lazy';
        im.addEventListener('error', () => {
          im.remove();
          box.classList.remove('has-img');
          box.classList.add('is-blank');
        }, { once: true });
        box.appendChild(im);
        box.title = `点击查看「${portrait.label || displayName}」立绘`;
        box.setAttribute('role', 'button');
        box.tabIndex = 0;
        const zoom = () => openOverlay('portrait', box, null, { src: portrait.src, title: portrait.label || displayName, note: noteText });
        box.addEventListener('click', zoom);
        box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoom(); } });
      }
      return box;
    }

    const card = el('section', 'gz-ihud');

    // 顶栏
    const head = el('header', 'gz-ihud-head');
    const idBox = el('div', 'gz-ihud-id');
    idBox.appendChild(el('span', 'gz-red-dot'));
    idBox.appendChild(el('span', 'gz-ihud-name', id.姓名 || '未建档蛊师'));
    if (present(id.化名)) idBox.appendChild(el('span', 'gz-pill-tag', '化名 · ' + id.化名));
    idBox.appendChild(el('span', 'gz-pill-tag', sd.线路 || '原创线'));
    if (present(stage.当前阶段)) idBox.appendChild(el('span', 'gz-sub', stage.当前阶段));

    const acts = el('div', 'gz-ihud-acts');
    if (isTreasureUnlocked(sd, topWin)) {
      const bhtB = el('button', 'gz-btn is-gold', '宝黄天'); bhtB.type = 'button'; bhtB.style.minHeight = '28px'; bhtB.style.padding = '2px 10px';
      bhtB.addEventListener('click', (e) => openOverlay('treasure', e.currentTarget));
      acts.appendChild(bhtB);
    }
    const ctrlB = el('button', 'gz-btn', isHaloActive(sd) ? '控制 · 光晕开' : '控制中心'); ctrlB.type = 'button'; ctrlB.style.minHeight = '28px'; ctrlB.style.padding = '2px 10px';
    ctrlB.addEventListener('click', (e) => openOverlay('control', e.currentTarget));
    const kbB = el('button', 'gz-btn', '知识库'); kbB.type = 'button'; kbB.style.minHeight = '28px'; kbB.style.padding = '2px 10px';
    kbB.addEventListener('click', (e) => openOverlay('kb', e.currentTarget));
    const swB = el('button', 'gz-btn', '切极简轻壳'); swB.type = 'button'; swB.style.minHeight = '28px'; swB.style.padding = '2px 10px';
    swB.addEventListener('click', () => { curMode = 'overlay'; saveMode('overlay'); render(); });
    const bigB = el('button', 'gz-btn is-red', '全屏大命簿 ⤢'); bigB.type = 'button'; bigB.style.minHeight = '28px'; bigB.style.padding = '2px 11px';
    bigB.addEventListener('click', (e) => openOverlay('overview', e.currentTarget));
    acts.appendChild(ctrlB); acts.appendChild(kbB); acts.appendChild(swB); acts.appendChild(bigB);
    head.appendChild(idBox); head.appendChild(acts);
    card.appendChild(head);

    // 四格核心遥测条
    const strip = el('div', 'gz-ihud-bar-strip');
    const s1 = el('div', 'gz-ihud-stat');
    s1.appendChild(el('span', '', '修为境界'));
    s1.appendChild(el('b', '', [cult.境界 || '无', cult.小境界].filter(present).join(' · ')));

    const s2 = el('div', 'gz-ihud-stat');
    s2.appendChild(el('span', '', '空窍真元余量'));
    s2.appendChild(el('b', '', [cult.真元, cult.真元余量 || (pct + '%')].filter(present).join(' ')));
    const m = el('div', 'gz-ihud-meter'); const mi = el('i'); mi.style.width = pct + '%'; m.appendChild(mi); s2.appendChild(m);

    const s3 = el('div', 'gz-ihud-stat');
    const hasSp = present(cult.特殊能源) && cult.特殊能源 !== '无';
    const hasImm = present(cult.仙元储备) && cult.仙元储备 !== '无';
    s3.appendChild(el('span', '', hasSp ? '特殊 / 二创能源' : (hasImm ? '仙元储备' : '本命蛊')));
    s3.appendChild(el('b', '', hasSp ? cult.特殊能源 : (hasImm ? cult.仙元储备 : fmt(id.本命蛊, '无'))));

    const s4 = el('div', 'gz-ihud-stat');
    s4.appendChild(el('span', '', '状态 · 元石'));
    s4.appendChild(el('b', '', `${fmt(cult.伤势与状态, '完好')} · ${res.元石 ?? 0} 元石`));

    strip.appendChild(s1); strip.appendChild(s2); strip.appendChild(s3); strip.appendChild(s4);
    card.appendChild(strip);

    // 分页标签（手机窄屏自动切换两字短标签，完整展示资源宝库与福地空窍）
    const imm = isImmortalState(sd);
    const matCount = records(res.材料).length;
    const goodsCount = records(res.财货).length;
    const tabs = [
      ['overview', '中枢概览', '概览'],
      ['aperture', imm ? `福地蛊藏 (${gus.length})` : `空窍蛊藏 (${gus.length})`, imm ? '福地' : '空窍'],
      ['resources', `资源宝库 (${matCount + goodsCount})`, '资源'],
      ...(imm || clones.length ? [['clones', `分身 (${clones.length})`, '分身']] : []),
      ['kills', `杀招 (${kms.length})`, '杀招'],
      ['rel', `因缘心声 (${rels.length})`, '心声'],
      ['events', '行迹任务', '纪事'],
    ];
    if (!tabs.some(([tid]) => tid === activeTab)) activeTab = 'overview';
    const tabBar = el('nav', 'gz-ihud-tabs');
    tabs.forEach(([tid, tlbl, tshort]) => {
      const b = el('button', 'gz-ihud-tab' + (tid === activeTab ? ' is-active' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'gz-lbl-full', tlbl));
      b.appendChild(el('span', 'gz-lbl-short', tshort));
      b.addEventListener('click', () => { activeTab = tid; render(); });
      tabBar.appendChild(b);
    });
    card.appendChild(tabBar);

    // 内容区
    const body = el('div', 'gz-ihud-body');

    if (activeTab === 'overview') {
      const g2 = el('div', 'gz-ihud-grid-2');
      const c1 = el('div', 'gz-ihud-card');
      c1.appendChild(el('strong', '', '身份与位置'));
      c1.appendChild(el('div', 'gz-sub', `身份：${fmt(id.身份)} · 资质：${fmt(id.资质)} · 体质：${fmt(id.体质, '无')}`));
      const pathTxt = present(id.自创流派)
        ? `自创·${String(id.自创流派).split('｜')[0]}`
        : (present(id.主修流派)
          ? (present(id.辅修流派) ? `${id.主修流派}（主）/ ${id.辅修流派}（辅）` : `${id.主修流派}（主）`)
          : fmt(id.流派));
      c1.appendChild(el('div', 'gz-sub', `流派：${pathTxt} · 本命蛊：${fmt(id.本命蛊)}`));
      c1.appendChild(el('div', 'gz-sub', `落点：${[place.所在区域, place.当前地点, place.当前时间].filter(present).join(' · ') || '—'}`));
      if (present(stage.当前章节)) c1.appendChild(el('div', 'gz-sub', `当前细章：${stage.当前章节}`));
      if (present(cult.战力评估)) c1.appendChild(el('div', 'gz-sub', `战力定位：${cult.战力评估}`));

      const c2 = el('div', 'gz-ihud-card');
      c2.appendChild(el('strong', '', '流派感悟与资源'));
      const ins = records(sd.流派境界);
      c2.appendChild(el('div', 'gz-sub', ins.length ? ins.map((x) => `${x.key}：${x.value}`).join(' ｜ ') : '暂无流派境界登记'));
      c2.appendChild(el('div', 'gz-sub', `元石：${res.元石 ?? 0} ｜ 仙元石：${res.仙元石 ?? 0} ｜ 材料 ${matCount} · 财货 ${goodsCount}`));
      if (present(res.元泉)) c2.appendChild(el('div', 'gz-sub', `元泉：${res.元泉}`));
      c2.appendChild(el('div', 'gz-sub', `窍藏：${fmt(ap.名称 || ap.品阶 || ap.类型, '空窍')}`));
      if (imm) {
        const blMeta = [
          present(ap.地灵) ? ('地灵：' + ap.地灵) : '',
          present(ap.光阴流速) ? ('流速 ' + ap.光阴流速) : '',
          present(ap.下次灾劫) ? ('灾劫：' + ap.下次灾劫) : '',
        ].filter(Boolean).join(' ｜ ');
        if (blMeta) c2.appendChild(el('div', 'gz-sub', blMeta));
      }
      if (isHaloActive(sd)) {
        const hs = (sd.系统 && sd.系统.智慧光晕 && sd.系统.智慧光晕.风格) || '大贤者';
        c2.appendChild(el('span', 'gz-pill-tag', `智慧光晕已开 · ${hs}`));
      }
      if (isHeavensWillActive(sd)) {
        const w = Number(sd.系统 && sd.系统.天意纠偏 && sd.系统.天意纠偏.盯防度) || 0;
        c2.appendChild(el('span', 'gz-pill-tag is-red', `天意纠偏开 · 盯防 ${w}/100`));
      }
      if (present(cult.特殊能源) && cult.特殊能源 !== '无') {
        c2.appendChild(el('span', 'gz-pill-tag is-red', '特殊能源：' + cult.特殊能源));
      }
      g2.appendChild(c1); g2.appendChild(c2);
      body.appendChild(g2);
    } else if (activeTab === 'aperture') {
      if (imm || present(ap.概况) || records(ap.道痕).length || records(ap.仙蛊屋).length) {
        const apCard = el('div', 'gz-ihud-card');
        const apHead = el('div'); apHead.style.display = 'flex'; apHead.style.justifyContent = 'space-between'; apHead.style.alignItems = 'center'; apHead.style.flexWrap = 'wrap'; apHead.style.gap = '6px';
        apHead.appendChild(el('strong', '', `${fmt(ap.名称, fmt(ap.类型, '空窍'))}${present(ap.品阶) ? ' · ' + ap.品阶 : ''}`));
        if (imm) apHead.appendChild(el('span', 'gz-pill-tag', '福地 / 洞天状态'));
        apCard.appendChild(apHead);
        if (imm) {
          const blGrid = el('div', 'gz-bl-grid');
          const calUrgent = /濒临|将至|不足|迫近|紧急|本月|数日/.test(String(ap.下次灾劫 || ''));
          [
            ['地灵 / 天灵', fmt(ap.地灵, '暂无')],
            ['光阴流速', fmt(ap.光阴流速, '待定')],
            ['下次灾劫', fmt(ap.下次灾劫, '平稳'), calUrgent],
            ['天地二气', fmt(ap.天地二气, '充沛稳固')],
          ].forEach(([k, val, warn]) => {
            const cell = el('div', 'gz-bl-cell');
            cell.appendChild(el('span', 'gz-sub', k));
            cell.appendChild(el('b', warn ? 'gz-val-red' : '', val));
            blGrid.appendChild(cell);
          });
          apCard.appendChild(blGrid);
        }
        if (present(ap.概况)) apCard.appendChild(el('div', 'gz-sub', '概况：' + ap.概况));
        const marks = records(ap.道痕);
        if (marks.length) {
          const parsedMarks = marks.map((m) => ({ key: m.key, raw: fmt(m.value), count: parseDaoCount(m.value) })).sort((a, b) => b.count - a.count);
          const priSchool = String(id.流派 || '');
          const calBox = el('div', 'gz-ihud-caliper');
          parsedMarks.forEach((m, rIdx) => {
            const isPri = rIdx === 0 || (priSchool && priSchool.includes(m.key));
            const onCnt = daoToCells(m.count, 16);
            const row = el('div', 'gz-ihud-caliper-row');
            row.appendChild(el('strong', '', m.key));
            const cells = el('div', 'gz-ihud-caliper-cells');
            for (let ci = 0; ci < 16; ci++) {
              cells.appendChild(el('i', ci < onCnt ? (isPri ? 'is-on-primary' : 'is-on-silver') : ''));
            }
            row.appendChild(cells);
            row.appendChild(el('span', 'gz-sub', m.raw));
            calBox.appendChild(row);
          });
          apCard.appendChild(calBox);
        }
        const houses = records(ap.仙蛊屋);
        if (houses.length) apCard.appendChild(el('div', 'gz-sub', '仙蛊屋：' + houses.map((h) => h.key).join('、')));
        const prods = records(ap.福地产出);
        if (prods.length) {
          apCard.appendChild(el('div', 'gz-sub', '福地产出：' + prods.map((p) => {
            const pv = p.value && typeof p.value === 'object' ? [p.value.周期, p.value.状态].filter(present).join('/') : fmt(p.value, '');
            return pv ? `${p.key}（${pv}）` : p.key;
          }).join(' ｜ ')));
        }
        body.appendChild(apCard);
      }
      const g2 = el('div', 'gz-ihud-grid-2');
      if (gus.length) {
        gus.forEach((g) => {
          const val = g.value && typeof g.value === 'object' ? g.value : {};
          const st = val.状态 || '活跃';
          const c = el('div', 'gz-ihud-card');
          const top = el('div'); top.style.display = 'flex'; top.style.justifyContent = 'space-between'; top.style.alignItems = 'center'; top.style.gap = '6px';
          top.appendChild(el('strong', '', g.key));
          top.appendChild(el('span', 'gz-pill-tag ' + bugStatusTone(st), st));
          c.appendChild(top);
          c.appendChild(el('div', 'gz-sub', [val.转数, val.流派 || val.道系, val.存放 ? ('存放：' + val.存放) : ''].filter(present).join(' · ')));
          if (present(val.能力)) c.appendChild(el('div', 'gz-sub', val.能力));
          g2.appendChild(c);
        });
      } else {
        g2.appendChild(el('div', 'gz-sub', '空窍暂无登记蛊虫。'));
      }
      body.appendChild(g2);
    } else if (activeTab === 'resources') {
      const mats = records(res.材料), goods = records(res.财货), prods = records(ap.福地产出), houses = records(ap.仙蛊屋);
      const topCard = el('div', 'gz-ihud-card');
      const rHead = el('div'); rHead.style.display = 'flex'; rHead.style.justifyContent = 'space-between'; rHead.style.alignItems = 'center'; rHead.style.flexWrap = 'wrap'; rHead.style.gap = '6px';
      rHead.appendChild(el('strong', '', '资产总览'));
      const openVaultBtn = el('button', 'gz-btn', '大命簿资源宝库 ⤢');
      openVaultBtn.type = 'button'; openVaultBtn.style.minHeight = '24px'; openVaultBtn.style.padding = '1px 9px'; openVaultBtn.style.fontSize = '11px';
      openVaultBtn.addEventListener('click', (e) => openOverlay('resources', e.currentTarget));
      rHead.appendChild(openVaultBtn);
      topCard.appendChild(rHead);
      topCard.appendChild(el('div', 'gz-sub', `元石：${res.元石 ?? 0} ｜ 仙元石：${res.仙元石 ?? 0} ｜ 元泉：${fmt(res.元泉, '暂无')}`));
      body.appendChild(topCard);

      const g2 = el('div', 'gz-ihud-grid-2');
      const cGoods = el('div', 'gz-ihud-card');
      cGoods.appendChild(el('strong', '', `财货与秘方奇物 (${goods.length})`));
      if (goods.length) {
        goods.forEach((g) => cGoods.appendChild(el('div', 'gz-sub', `${g.key}：${fmt(g.value, '随身持物')}`)));
      } else {
        cGoods.appendChild(el('div', 'gz-sub', '暂无登记财货、秘方或大千奇物。'));
      }

      const cMats = el('div', 'gz-ihud-card');
      cMats.appendChild(el('strong', '', `仓中材料与仙材 (${mats.length})`));
      if (mats.length) {
        mats.forEach((m) => cMats.appendChild(el('div', 'gz-sub', `${m.key}：${fmt(m.value, '1')}`)));
      } else {
        cMats.appendChild(el('div', 'gz-sub', '暂无登记材料。'));
      }
      g2.appendChild(cGoods); g2.appendChild(cMats);
      body.appendChild(g2);

      if (prods.length || houses.length) {
        const cAp = el('div', 'gz-ihud-card');
        cAp.appendChild(el('strong', '', '福地产出与仙蛊屋'));
        if (prods.length) cAp.appendChild(el('div', 'gz-sub', '产出：' + prods.map((p) => p.key).join('、')));
        if (houses.length) cAp.appendChild(el('div', 'gz-sub', '仙蛊屋：' + houses.map((h) => h.key).join('、')));
        body.appendChild(cAp);
      }
    } else if (activeTab === 'clones') {
      if (clones.length) {
        clones.forEach((cl) => {
          const cv = cl.value && typeof cl.value === 'object' ? cl.value : {};
          const stTxt = cv.状态 || '活跃';
          const c = el('div', 'gz-ihud-card');
          const row = el('div', 'gz-rel-card-layout');
          const p = resolveCharacterPortrait(base, cl.key, { sd, extraText: [cv.身份伪装, cv.流派, cv.备注].filter(present).join(' ') });
          row.appendChild(makeSmallAvatar(p, cl.key, [cv.修为, cv.流派, cv.身份伪装].filter(present).join(' · ')));

          const main = el('div', 'gz-rel-card-main');
          const top = el('div'); top.style.display = 'flex'; top.style.justifyContent = 'space-between'; top.style.alignItems = 'center'; top.style.gap = '6px'; top.style.flexWrap = 'wrap';
          top.appendChild(el('strong', '', `${cl.key}${cv.修为 ? ' · ' + cv.修为 : ''}`));
          top.appendChild(el('span', 'gz-pill-tag ' + bugStatusTone(stTxt), stTxt));
          main.appendChild(top);
          main.appendChild(el('div', 'gz-sub', [cv.流派, cv.身份伪装, cv.位置 ? ('位置：' + cv.位置) : ''].filter(present).join(' · ')));
          if (present(cv.仙窍) || present(cv.核心蛊)) {
            main.appendChild(el('div', 'gz-sub', [cv.仙窍 ? ('仙窍：' + cv.仙窍) : '', cv.核心蛊 ? ('核心蛊：' + cv.核心蛊) : ''].filter(Boolean).join(' ｜ ')));
          }
          if (present(cv.任务)) main.appendChild(el('div', 'gz-voice-box', '任务：' + cv.任务));
          const actB = el('button', 'gz-btn is-red', '切分身行动');
          actB.type = 'button'; actB.style.minHeight = '24px'; actB.style.padding = '1px 9px'; actB.style.fontSize = '11px'; actB.style.justifySelf = 'start';
          actB.addEventListener('click', () => sendToHostInput(`【切换分身视角·${cl.key}】我分出一缕心神主掌分身「${cl.key}」（${[cv.修为, cv.流派, cv.位置].filter(present).join('·')}），继续推进布局：`));
          main.appendChild(actB);

          row.appendChild(main);
          c.appendChild(row);
          body.appendChild(c);
        });
      } else {
        const emp = el('div', 'gz-ihud-card');
        emp.appendChild(el('strong', '', '当前尚未炼制或登记分身'));
        emp.appendChild(el('div', 'gz-sub', '成仙后通过分魂/纯梦求真体/分身秘法炼成分身后会自动记录于此；也可进「全屏大命簿 → 分身状态」手动登记。'));
        const goBig = el('button', 'gz-btn', '去大命簿登记分身 ›'); goBig.type = 'button'; goBig.style.minHeight = '26px'; goBig.style.justifySelf = 'start';
        goBig.addEventListener('click', (e) => openOverlay('clones', e.currentTarget));
        emp.appendChild(goBig);
        body.appendChild(emp);
      }
    } else if (activeTab === 'kills') {
      const g2 = el('div', 'gz-ihud-grid-2');
      if (kms.length) {
        kms.forEach((km) => {
          const val = km.value && typeof km.value === 'object' ? km.value : {};
          const isRes = val.形态 === '残方';
          const coreGu = val.核心蛊 || val.构成蛊虫 || '';
          const c = el('div', 'gz-ihud-card');
          const top = el('div'); top.style.display = 'flex'; top.style.justifyContent = 'space-between'; top.style.alignItems = 'center';
          top.appendChild(el('strong', '', km.key));
          top.appendChild(el('span', 'gz-pill-tag' + (isRes ? ' is-dormant' : ''), isRes ? '残方' : '可推演'));
          c.appendChild(top);
          c.appendChild(el('div', 'gz-sub', [val.流派, coreGu ? ('核心：' + coreGu) : '', val.消耗 ? ('消耗：' + val.消耗) : ''].filter(present).join(' · ')));
          if (present(val.效果)) c.appendChild(el('div', 'gz-sub', val.效果));
          if (!isRes) {
            const useB = el('button', 'gz-btn is-red', '推演此招');
            useB.type = 'button'; useB.style.minHeight = '26px'; useB.style.justifySelf = 'start';
            useB.addEventListener('click', () => sendToHostInput(`我心念一动，催动「${coreGu || '诸蛊'}」施展杀招「${km.key}」——${val.效果 || ''}。`));
            c.appendChild(useB);
          }
          g2.appendChild(c);
        });
      } else {
        g2.appendChild(el('div', 'gz-sub', '当前暂无登记杀招。'));
      }
      body.appendChild(g2);
    } else if (activeTab === 'rel') {
      if (rels.length) {
        rels.forEach((r) => {
          const val = r.value && typeof r.value === 'object' ? r.value : {};
          const c = el('div', 'gz-ihud-card');
          const row = el('div', 'gz-rel-card-layout');
          const p = resolveCharacterPortrait(base, r.key, { sd, extraText: [val.外貌特征, val.备注, val.关系, val.修为].filter(present).join(' ') });
          row.appendChild(makeSmallAvatar(p, r.key, [val.修为, val.立场, val.外貌特征].filter(present).join(' · ')));

          const main = el('div', 'gz-rel-card-main');
          const top = el('div'); top.style.display = 'flex'; top.style.justifyContent = 'space-between'; top.style.alignItems = 'center'; top.style.flexWrap = 'wrap'; top.style.gap = '6px';
          top.appendChild(el('strong', '', `${r.key}${val.修为 ? ' · ' + val.修为 : ''}`));
          const kbChar = el('button', 'gz-btn', '查人物志'); kbChar.type = 'button'; kbChar.style.minHeight = '24px'; kbChar.style.padding = '1px 9px'; kbChar.style.fontSize = '11px';
          kbChar.addEventListener('click', (e) => openOverlay('kb', e.currentTarget, r.key));
          top.appendChild(kbChar);
          main.appendChild(top);
          main.appendChild(el('div', 'gz-sub', `对玩家：${val.对玩家关系 || val.关系 || '—'}${present(val.对玩家好感) ? '（好感 ' + val.对玩家好感 + '）' : ''}${present(val.对他人关系) ? ' ｜ 对他人：' + val.对他人关系 : ''}`));
          const voice = extractVoiceText(val.心声);
          if (voice) main.appendChild(el('div', 'gz-voice-box', '心声：' + voice));
          const apInfo = val.空窍情况 && typeof val.空窍情况 === 'object' ? val.空窍情况 : null;
          if (apInfo) {
            const kGu = Array.isArray(apInfo.已知蛊虫) ? apInfo.已知蛊虫.join('、') : fmt(apInfo.已知蛊虫, '未知（?）');
            main.appendChild(el('div', 'gz-fog-box', `空窍情报：真元 ${fmt(apInfo.真元余量, '未知（?）')} ｜ 已知蛊：${kGu} ｜ 未暴露底牌：${fmt(apInfo.未暴露底牌, '未知（?）')}`));
          }
          row.appendChild(main);
          c.appendChild(row);
          body.appendChild(c);
        });
      } else {
        body.appendChild(el('div', 'gz-sub', '暂无登记关键关系。'));
      }
      const isFY = String(sd.线路 || '').includes('方源');
      if (!isFY && isPreFyEra(sd)) {
        const fc = el('div', 'gz-ihud-card');
        fc.appendChild(el('strong', '', `独立沙盒纪元 · ${fmt(stage.纪年, '方源出生前')}`));
        fc.appendChild(el('div', 'gz-sub', '当前年代早于原著古月方源降世，方源动态与原著十八阶段时间线已自动静默。'));
        body.appendChild(fc);
      } else if (!isFY && sd.方源动态) {
        const fy = sd.方源动态;
        const fc = el('div', 'gz-ihud-card');
        const row = el('div', 'gz-rel-card-layout');
        const fyP = resolveFangYuanStagePortrait(base, sd, fy.伪装身份 || '');
        row.appendChild(makeSmallAvatar(fyP, '古月方源', `${fy.伪装身份 || '古月方源'} · ${fy.修为 || ''}`));
        const main = el('div', 'gz-rel-card-main');
        main.appendChild(el('strong', '', `暗线 NPC · 方源动态（${fy.伪装身份 || '古月方源'} · ${fy.修为 || '—'}）`));
        main.appendChild(el('div', 'gz-sub', `位置：${fy.位置 || '暗中行进'} ｜ 敌对度：${fy.敌对度 ?? 0} ｜ 掌握情报：${fy.掌握玩家情报量 ?? 0}`));
        if (present(fy.阶段目标状态)) main.appendChild(el('div', 'gz-voice-box', '阶段目标销账：' + fy.阶段目标状态));
        row.appendChild(main);
        fc.appendChild(row);
        body.appendChild(fc);
      } else if (isFY && sd.方源线) {
        const cq = sd.方源线.春秋蝉状态 || {}, ty = sd.方源线.天意与宿命 || {};
        const fc = el('div', 'gz-ihud-card');
        fc.appendChild(el('strong', '', `春秋蝉（${cq.状态 || '沉眠恢复'} · ${cq.恢复度 ?? 0}%）`));
        fc.appendChild(el('div', 'gz-sub', `天意盯防度：${ty.天意盯防度 ?? 0}% ｜ 宿命蛊：${ty.宿命蛊 || '完好'} ｜ 光阴长河：${ty.光阴长河 || '平静'}`));
        body.appendChild(fc);
      }
    } else if (activeTab === 'events') {
      const task = sd.任务 || {}, curT = records(task.当前任务), histT = records(task.任务记录), evs = records(sd.近期事件);
      const compMini = el('div', 'gz-ihud-card');
      const cmHead = el('div'); cmHead.style.display = 'flex'; cmHead.style.justifyContent = 'space-between'; cmHead.style.alignItems = 'center'; cmHead.style.flexWrap = 'wrap'; cmHead.style.gap = '6px';
      cmHead.appendChild(el('strong', '', '原著剧情罗盘 · 6 卷 2,335 逐章节点'));
      const cmActs = el('div'); cmActs.style.display = 'flex'; cmActs.style.gap = '6px';
      const openCompBtn = el('button', 'gz-btn is-red', '打开 2,335 节回轨罗盘 ⤢');
      openCompBtn.type = 'button'; openCompBtn.style.minHeight = '24px'; openCompBtn.style.padding = '1px 9px'; openCompBtn.style.fontSize = '11px';
      openCompBtn.addEventListener('click', (e) => openOverlay('events', e.currentTarget));
      const openHwBtn = el('button', 'gz-btn', isHeavensWillActive(sd) ? '天意纠偏：开' : '天意纠偏：关');
      openHwBtn.type = 'button'; openHwBtn.style.minHeight = '24px'; openHwBtn.style.padding = '1px 9px'; openHwBtn.style.fontSize = '11px';
      openHwBtn.addEventListener('click', (e) => openOverlay('control', e.currentTarget));
      cmActs.appendChild(openHwBtn); cmActs.appendChild(openCompBtn);
      cmHead.appendChild(cmActs);
      compMini.appendChild(cmHead);
      compMini.appendChild(el('div', 'gz-sub', `当前阶段：${fmt(stage.当前阶段, '01_卷1上·重生蛰伏')} ｜ 当前细章：${fmt(stage.当前章节, '按阶段自动路由')}`));
      body.appendChild(compMini);

      const g2 = el('div', 'gz-ihud-grid-2');
      const c1 = el('div', 'gz-ihud-card');
      c1.appendChild(el('strong', '', `进行中任务 (${curT.length})`));
      if (curT.length) curT.forEach((t) => c1.appendChild(el('div', 'gz-sub', `${t.key}：${fmt(t.value)}`)));
      else c1.appendChild(el('div', 'gz-sub', '暂无挂起任务'));
      const c2 = el('div', 'gz-ihud-card');
      c2.appendChild(el('strong', '', `近期事件 (${evs.length}) & 已归档 (${histT.length})`));
      if (evs.length) evs.forEach((e) => c2.appendChild(el('div', 'gz-sub', `${e.key}：${fmt(e.value)}`)));
      else c2.appendChild(el('div', 'gz-sub', '暂无近期事件'));
      g2.appendChild(c1); g2.appendChild(c2);
      body.appendChild(g2);
    }

    card.appendChild(body);

    // 底部快捷行动栏
    const foot = el('footer', 'gz-ihud-foot');
    const qRow = el('div', 'gz-quick-strip');
    QUICK_ACTIONS.forEach(([lbl, txt]) => {
      const b = el('button', 'gz-btn', lbl);
      b.type = 'button'; b.style.minHeight = '28px'; b.style.padding = '2px 10px';
      b.addEventListener('click', () => sendToHostInput(txt));
      qRow.appendChild(b);
    });
    foot.appendChild(qRow);
    foot.appendChild(el('span', 'gz-sub', isLatest ? `V${VERSION} 实时楼层` : '历史快照'));
    card.appendChild(foot);
    return card;
  }

  function render() {
    root.replaceChildren(curMode === 'overlay' ? renderCompactShell() : renderInlineCard(), toastEl);
  }

  function onExternalModeChange(ev) {
    const next = ev && ev.detail;
    if ((next === 'inline' || next === 'overlay') && next !== curMode) {
      curMode = next;
      render();
    }
  }
  function onExternalStateChange(ev) {
    if (ev && ev.detail && typeof ev.detail === 'object') {
      curData = ev.detail;
    }
    render();
  }
  function onExternalPaletteChange(ev) {
    syncPaletteAttr(ev && ev.detail);
  }
  topWin.addEventListener('gz-v6-hud-mode', onExternalModeChange);
  topWin.addEventListener('gz-v7-state-updated', onExternalStateChange);
  topWin.addEventListener('gz-v7-palette-changed', onExternalPaletteChange);

  container.replaceChildren(root);
  render();

  return {
    update(nextData, meta = {}) {
      curData = nextData || {};
      if (meta.messageId !== undefined) messageId = meta.messageId;
      if (meta.isLatest !== undefined) isLatest = meta.isLatest;
      render();
    },
    setMode(m) {
      if (m === 'inline' || m === 'overlay') { curMode = m; saveMode(m); render(); }
    },
    destroy() {
      clearTimeout(toastTimer);
      topWin.removeEventListener('gz-v6-hud-mode', onExternalModeChange);
      topWin.removeEventListener('gz-v7-state-updated', onExternalStateChange);
      topWin.removeEventListener('gz-v7-palette-changed', onExternalPaletteChange);
      root.remove();
    },
  };
}
