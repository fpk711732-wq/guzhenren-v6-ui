/**
 * 《蛊真人 V6.0》外置单例全屏大面板「命簿·全卷」 (panel.mjs)
 * - 桌面端 (>560px) 经 Tavern Helper 版本锁定远程 import() 挂载
 * - 严格遵守 DESIGN.md：.gz-v6-root 隔离、禁 scrollIntoView、零未消毒 innerHTML、双处头像同步、
 *   底部扁圆悬浮栏、挤压左推留白顶落切页、左侧正红细条四仪抽屉、iOS 液体玻璃知识库与 C1 数据绑定
 */
import { createKbModal, resolveTopWindow, ensureStylesheetInDoc } from './lib/kb-modal.mjs';

const VERSION = '7.0.3';

function makeEl(doc) {
  return function el(tag, cls, text) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  };
}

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

function parseEssencePct(str) {
  const s = String(str || '');
  const mPct = s.match(/(\d+(?:\.\d+)?)\s*%/);
  if (mPct) return Math.max(0, Math.min(100, parseFloat(mPct[1])));
  const map = { '十成': 100, '九成': 90, '八成': 80, '七成': 70, '六成': 60, '五成': 50, '四成': 40, '三成': 30, '两成': 20, '二成': 20, '一成': 10, '见底': 4, '枯竭': 0 };
  for (const [k, v] of Object.entries(map)) { if (s.includes(k)) return v; }
  return 78;
}

function extractVoiceText(voice) {
  if (!voice) return '';
  if (typeof voice === 'string') return voice.trim();
  if (typeof voice === 'object') {
    const parts = [voice.未言之语, voice.所思所图, voice.对玩家, voice.当前情绪].filter(present);
    return parts.join(' · ').trim();
  }
  return String(voice);
}

function bugStatusTone(status) {
  const s = String(status || '活跃');
  if (/休眠|沉眠|蛰伏|封印/.test(s)) return 'is-dormant';
  if (/虚弱|饥饿|受损|破损|狂乱|濒死|反噬/.test(s)) return 'is-red';
  return '';
}

function getScopeId(topWin) {
  try {
    const ctx = topWin.SillyTavern && topWin.SillyTavern.getContext ? topWin.SillyTavern.getContext() : null;
    if (ctx) {
      const c = ctx.characterId ?? ctx.characterName ?? 'gzr';
      const ch = ctx.chatId ?? (ctx.chat_metadata && ctx.chat_metadata.id) ?? 'chat';
      return String(c + '::' + ch).replace(/[^\w\u3400-\u9fff:.-]+/g, '_');
    }
  } catch (_) {}
  return 'local::preview';
}

function detectStPersonaAvatar(doc) {
  const sels = [
    '#user_avatar_block .avatar.selected img',
    '#user_avatar_block .avatar img',
    '#persona-management-block .avatar img',
    '.mes[is_user="true"] .avatar img',
  ];
  for (const sel of sels) {
    try {
      const img = doc.querySelector(sel);
      if (img && img.src) return img.src;
    } catch (_) {}
  }
  return '';
}

function appendToHostInput(doc, text, toastFn) {
  const ta = doc.getElementById('send_textarea');
  if (!ta) {
    toastFn('已复制思路（未检测到酒馆输入框）：' + text.slice(0, 26) + '…');
    return false;
  }
  ta.value = (ta.value ? ta.value + '\n' : '') + text;
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  ta.focus();
  toastFn('已填入酒馆输入框');
  return true;
}

const QUICK_ACTIONS = [
  ['探查四周', '我放缓脚步，暗中运转侦查手段，将四周地形、气息与暗处蛊虫痕迹逐一纳入视野。'],
  ['打坐恢复真元', '我寻一处僻静所在盘膝入定，温养空窍窍壁，缓慢恢复损耗的真元。'],
  ['查验喂养蛊虫', '我沉入心神逐一检查空窍内诸蛊的饱食与休眠状态，按序投喂食料安抚蛊性。'],
  ['推演杀招', '我调动空窍内核心蛊虫反复试验衔接节奏，打磨杀招细节与真元耗损。'],
  ['打探风声', '我不动声色地在坊市与茶肆间游走，旁敲侧击打探各方势力与近期变故。'],
];

const KB_MEGA_COLS = [
  {
    title: '原著核心知识库（iOS 液体玻璃弹开）', big: true,
    items: [
      { id: 'chars', label: '原著角色志（横向叙事）', sub: '589 位 · 无图留冷白空白底' },
      { id: 'immortal', label: '仙蛊图鉴', sub: '231 只六至九转仙蛊' },
      { id: 'mortal', label: '凡蛊图鉴', sub: '491 只一至五转凡蛊' },
      { id: 'kills', label: '杀招配方库', sub: '395 套凡/仙/战场杀招' },
    ],
  },
  {
    title: '世界观与规则速查', big: false,
    items: [
      { id: 'world', label: '蛊仙跨转质变与反人海铁律', sub: '83 篇设定' },
      { id: 'world', label: '商家城演武与五域格局', sub: '势力分布' },
      { id: 'world', label: '空窍仙窍与灾劫道痕', sub: '修行总纲' },
    ],
  },
  {
    title: '外挂二创扩展图鉴（独立分栏）', big: false,
    items: [
      { id: 'fanon', label: '天与暴君蛊（七转力道）', sub: '硬门槛隔离' },
      { id: 'fanon', label: '观世山海 · 阴阳八卦空窍', sub: '特殊能源兼容' },
      { id: 'fanon', label: '七宗罪 / 四凶 / 文兵道门', sub: '共 220 条' },
    ],
  },
];

export function mountPanel(options = {}) {
  const topWin = options.targetWindow || resolveTopWindow();
  const doc = topWin.document;
  const el = makeEl(doc);

  if (topWin.__GZ_V6_PANEL__ && typeof topWin.__GZ_V6_PANEL__.destroy === 'function') {
    topWin.__GZ_V6_PANEL__.destroy();
  }

  const baseUrl = (options.baseUrl || new URL('./', import.meta.url).href).replace(/\/?$/, '/');
  ensureStylesheetInDoc(baseUrl, doc);

  const root = el('div', 'gz-v6-root');
  root.id = 'gzV6PanelRoot';
  root.setAttribute('data-gz-reduced', 'false');
  doc.body.appendChild(root);

  const shell = el('dialog', 'gz-overlay-shell');
  shell.dataset.gzVer = VERSION;
  shell.setAttribute('aria-modal', 'true');
  shell.setAttribute('aria-label', '蛊真人 V7 命簿全卷');
  shell.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  root.appendChild(shell);

  let shellSyncTimer = 0;
  function syncShellRect() {
    if (!shell.classList.contains('is-open')) return;
    const vv = topWin.visualViewport;
    const vw = Math.max(240, Math.round((vv && vv.width) || topWin.innerWidth || doc.documentElement.clientWidth || 390));
    const vh = Math.max(240, Math.round((vv && vv.height) || topWin.innerHeight || doc.documentElement.clientHeight || 640));
    shell.style.setProperty('position', 'fixed', 'important');
    shell.style.setProperty('display', 'block', 'important');
    shell.style.setProperty('inset', 'auto', 'important');
    shell.style.setProperty('top', '0px', 'important');
    shell.style.setProperty('left', '0px', 'important');
    shell.style.setProperty('right', 'auto', 'important');
    shell.style.setProperty('bottom', 'auto', 'important');
    shell.style.setProperty('width', vw + 'px', 'important');
    shell.style.setProperty('height', vh + 'px', 'important');
    shell.style.setProperty('max-width', 'none', 'important');
    shell.style.setProperty('max-height', 'none', 'important');
    shell.style.setProperty('margin', '0', 'important');
    shell.style.setProperty('padding', '0', 'important');
    shell.style.setProperty('border', '0', 'important');
    shell.style.setProperty('border-radius', '0', 'important');
    shell.style.setProperty('transform', 'none', 'important');
    try {
      const r = shell.getBoundingClientRect();
      const targetTop = (vv && vv.offsetTop) ? vv.offsetTop : 0;
      const targetLeft = (vv && vv.offsetLeft) ? vv.offsetLeft : 0;
      if (Math.abs(r.top - targetTop) > 1.5) shell.style.setProperty('top', Math.round(targetTop - r.top) + 'px', 'important');
      if (Math.abs(r.left - targetLeft) > 1.5) shell.style.setProperty('left', Math.round(targetLeft - r.left) + 'px', 'important');
    } catch (_) {}
  }
  let shellVpBound = false;
  function bindShellSync() {
    if (shellVpBound) return;
    shellVpBound = true;
    topWin.addEventListener('resize', syncShellRect, { passive: true });
    topWin.addEventListener('scroll', syncShellRect, { passive: true });
    if (topWin.visualViewport) {
      topWin.visualViewport.addEventListener('resize', syncShellRect);
      topWin.visualViewport.addEventListener('scroll', syncShellRect);
    }
  }
  function unbindShellSync() {
    if (!shellVpBound) return;
    shellVpBound = false;
    topWin.removeEventListener('resize', syncShellRect);
    topWin.removeEventListener('scroll', syncShellRect);
    if (topWin.visualViewport) {
      topWin.visualViewport.removeEventListener('resize', syncShellRect);
      topWin.visualViewport.removeEventListener('scroll', syncShellRect);
    }
  }

  const vp = el('div', 'gz-panel-vp');
  shell.appendChild(vp);

  const toastEl = el('div', 'gz-toast');
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  root.appendChild(toastEl);

  const avFileInput = el('input');
  avFileInput.type = 'file';
  avFileInput.accept = 'image/png,image/jpeg,image/webp';
  avFileInput.hidden = true;
  root.appendChild(avFileInput);

  const kb = createKbModal({ baseUrl, mountRoot: root, useTopWindow: false });

  let state = {
    data: null,
    messageId: null,
    isLatest: true,
    adapter: options.adapter || null,
    activeTab: 'overview',
    dockPinned: false,
    railOpen: false,
    railKey: 'aperture',
    tabTimers: [],
    toastTimer: 0,
    destroyed: false,
  };

  function toast(msg, bad = false) {
    clearTimeout(state.toastTimer);
    toastEl.textContent = String(msg);
    toastEl.classList.toggle('is-bad', bad);
    toastEl.classList.add('is-show');
    state.toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2600);
  }

  function readCustomAvatar() {
    try { return topWin.localStorage.getItem('gzr-v6:avatar:' + getScopeId(topWin)) || ''; } catch (_) { return ''; }
  }
  function saveCustomAvatar(dataUrl) {
    try {
      if (!dataUrl) topWin.localStorage.removeItem('gzr-v6:avatar:' + getScopeId(topWin));
      else topWin.localStorage.setItem('gzr-v6:avatar:' + getScopeId(topWin), dataUrl);
      return true;
    } catch (_) { return false; }
  }

  function resolveAvatars(sd) {
    const custom = readCustomAvatar();
    if (custom) return { mask: custom, center: custom, isCustom: true, source: '本地自定义头像' };
    const isFY = String((sd && sd.线路) || '').includes('方源');
    if (!isFY) {
      const persona = detectStPersonaAvatar(doc);
      if (persona) return { mask: persona, center: persona, isCustom: true, source: '酒馆 Persona 头像' };
    }
    return {
      mask: baseUrl + 'assets/fangyuan_avatar_full.jpg',
      center: baseUrl + 'assets/fangyuan_center.png',
      isCustom: false,
      source: '默认立绘',
    };
  }

  function fetchLiveData(explicit) {
    if (explicit && explicit.data) {
      state.data = explicit.data;
      state.messageId = explicit.messageId ?? null;
      state.isLatest = explicit.isLatest !== false;
      if (explicit.adapter) state.adapter = explicit.adapter;
      return;
    }
    if (state.adapter && typeof state.adapter.getData === 'function') {
      const snap = state.adapter.getData();
      state.data = snap.data;
      state.messageId = snap.messageId ?? 1;
      state.isLatest = snap.isLatest !== false;
      return;
    }
    try {
      const mvu = topWin.Mvu || window.Mvu;
      if (mvu && typeof mvu.getMvuData === 'function') {
        const lid = typeof topWin.getLastMessageId === 'function'
          ? topWin.getLastMessageId()
          : (typeof window.getLastMessageId === 'function' ? window.getLastMessageId() : null);
        const targetId = state.messageId !== null ? state.messageId : lid;
        if (targetId !== null) {
          const pack = mvu.getMvuData({ type: 'message', message_id: targetId });
          if (pack && pack.stat_data) {
            state.data = pack.stat_data;
            state.isLatest = (lid === null || targetId === lid);
          }
        }
      }
    } catch (_) {}
  }

  /* ─── 顶部吸顶栏（下滑后向上收起退场） + Apple 知识库大菜单 ─── */
  const topAnchor = el('div', 'gz-top-anchor');
  const navBar = el('div', 'gz-nav-bar');
  const navLeft = el('div', 'gz-nav-left');
  navLeft.appendChild(el('span', 'gz-brand-mark', '命'));
  const topTabs = el('div', 'gz-nav-tabs');
  topTabs.setAttribute('role', 'tablist');

  const TABS = [
    ['overview', '命盘中枢'],
    ['aperture', '空窍蛊藏'],
    ['rel', '因缘心声'],
    ['events', '行迹任务'],
  ];
  TABS.forEach(([id, label]) => {
    const b = el('button', 'gz-nav-tab' + (id === 'overview' ? ' is-active' : ''), label);
    b.type = 'button';
    b.dataset.gzTab = id;
    b.addEventListener('click', () => switchTab(id, false));
    topTabs.appendChild(b);
  });
  navLeft.appendChild(topTabs);

  const navRight = el('div', 'gz-nav-right');
  const megaBtn = el('button', 'gz-arrow-btn');
  megaBtn.type = 'button';
  megaBtn.setAttribute('aria-expanded', 'false');
  megaBtn.appendChild(el('span', 'gz-red-dot'));
  megaBtn.appendChild(el('span', '', '知识库'));
  megaBtn.appendChild(el('span', 'gz-chev', '▾'));

  const avBtn = el('button', 'gz-btn', '换头像');
  avBtn.type = 'button'; avBtn.style.minHeight = '30px';
  avBtn.addEventListener('click', () => { avFileInput.value = ''; avFileInput.click(); });

  const avResetBtn = el('button', 'gz-btn', '还原立绘');
  avResetBtn.type = 'button'; avResetBtn.style.minHeight = '30px';
  avResetBtn.hidden = !readCustomAvatar();
  avResetBtn.addEventListener('click', () => {
    saveCustomAvatar('');
    avResetBtn.hidden = true;
    renderAll();
    toast('已还原默认立绘');
  });

  const modeInlineBtn = el('button', 'gz-btn', '切楼内状态栏');
  modeInlineBtn.type = 'button'; modeInlineBtn.style.minHeight = '30px';
  modeInlineBtn.addEventListener('click', () => {
    try { topWin.localStorage.setItem('gzr-v6:hud-mode', 'inline'); } catch (_) {}
    try { topWin.dispatchEvent(new topWin.CustomEvent('gz-v6-hud-mode', { detail: 'inline' })); } catch (_) {}
    close();
    toast('已切换为跟在聊天后面的楼内冷白状态栏');
  });

  const closeBtn = el('button', 'gz-btn is-black', '收起命簿');
  closeBtn.type = 'button'; closeBtn.style.minHeight = '30px';
  closeBtn.addEventListener('click', close);

  navRight.appendChild(megaBtn);
  navRight.appendChild(modeInlineBtn);
  navRight.appendChild(avBtn);
  navRight.appendChild(avResetBtn);
  navRight.appendChild(closeBtn);
  navBar.appendChild(navLeft);
  navBar.appendChild(navRight);
  topAnchor.appendChild(navBar);

  const megaMenu = el('div', 'gz-apple-mega');
  const megaGrid = el('div', 'gz-mega-grid');
  KB_MEGA_COLS.forEach((col) => {
    const w = el('div');
    w.appendChild(el('h4', 'gz-mega-title', col.title));
    const ul = el('ul', 'gz-mega-list');
    col.items.forEach((it) => {
      const li = el('li');
      const b = el('button', col.big ? 'gz-mega-big' : 'gz-mega-sub');
      b.type = 'button';
      b.appendChild(el('span', '', it.label));
      b.appendChild(el('small', '', it.sub));
      b.addEventListener('click', () => { setMega(false); kb.open(it.id, b); });
      li.appendChild(b);
      ul.appendChild(li);
    });
    w.appendChild(ul);
    megaGrid.appendChild(w);
  });
  megaMenu.appendChild(megaGrid);
  topAnchor.appendChild(megaMenu);
  vp.appendChild(topAnchor);

  const megaVeil = el('div', 'gz-mega-veil');
  vp.appendChild(megaVeil);
  function setMega(open) {
    megaBtn.setAttribute('aria-expanded', String(open));
    megaMenu.classList.toggle('is-open', open);
    megaVeil.classList.toggle('is-open', open);
  }
  megaBtn.addEventListener('click', () => setMega(megaBtn.getAttribute('aria-expanded') !== 'true'));
  megaVeil.addEventListener('click', () => setMega(false));

  /* ─── 四个分页容器 ─── */
  const viewsWrap = el('div');
  vp.appendChild(viewsWrap);
  const viewEls = {};
  TABS.forEach(([id]) => {
    const v = el('div', 'gz-pview');
    v.dataset.gzView = id;
    v.hidden = id !== 'overview';
    viewsWrap.appendChild(v);
    viewEls[id] = v;
  });

  /* ─── 底部扁圆形液体玻璃悬浮状态条（下滑自动出现，手机端自动紧凑短标签全显） ─── */
  const SHORT_LABELS = { overview: '中枢', aperture: '空窍', rel: '心声', events: '纪事' };
  const floatDock = el('nav', 'gz-float-dock');
  floatDock.setAttribute('aria-label', '命簿底部悬浮状态栏');
  TABS.forEach(([id, label]) => {
    const b = el('button', 'gz-dock-btn' + (id === 'overview' ? ' is-active' : ''));
    b.type = 'button';
    b.dataset.gzTab = id;
    b.appendChild(el('span', 'gz-dock-dot'));
    b.appendChild(el('span', 'gz-lbl-full', label));
    b.appendChild(el('span', 'gz-lbl-short', SHORT_LABELS[id] || label));
    b.addEventListener('click', () => switchTab(id, true));
    floatDock.appendChild(b);
  });
  floatDock.appendChild(el('span', 'gz-dock-sep'));
  const dockKb = el('button', 'gz-dock-chip');
  dockKb.type = 'button';
  dockKb.setAttribute('aria-label', '打开远程知识库');
  dockKb.appendChild(el('span', 'gz-lbl-full', '知识库 ↗'));
  dockKb.appendChild(el('span', 'gz-lbl-short', '图鉴'));
  dockKb.addEventListener('click', () => kb.open('chars', dockKb));
  floatDock.appendChild(dockKb);

  const dockTop = el('button', 'gz-dock-chip');
  dockTop.type = 'button';
  dockTop.setAttribute('aria-label', '返回顶部');
  dockTop.appendChild(el('span', 'gz-lbl-full', '↑ 顶部'));
  dockTop.appendChild(el('span', 'gz-lbl-short', '↑'));
  dockTop.addEventListener('click', () => {
    state.dockPinned = false;
    if (state.activeTab !== 'overview') switchTab('overview', false);
    else { vp.scrollTo({ top: 0, behavior: 'smooth' }); syncDock(false); }
  });
  floatDock.appendChild(dockTop);

  const dockClose = el('button', 'gz-dock-chip', '✕');
  dockClose.type = 'button';
  dockClose.setAttribute('aria-label', '关闭命簿');
  dockClose.addEventListener('click', close);
  floatDock.appendChild(dockClose);
  shell.appendChild(floatDock);

  /* ─── 滚动驱动：Nirvana 头像遮罩压缩 + 顶栏退场 / 底部扁圆悬浮栏弹起 ─── */
  let maskRefs = null;
  function syncDock(force) {
    const show = force || state.dockPinned || vp.scrollTop > 46;
    topAnchor.classList.toggle('is-retracted', show);
    shell.classList.toggle('is-dock-visible', show);
  }

  function onScroll() {
    const y = vp.scrollTop;
    if (state.activeTab === 'overview' && y < 14 && !state.dockPinned) syncDock(false);
    else if (y > 46) syncDock(true);
    revealVisible(viewEls[state.activeTab]);
    if (state.activeTab === 'overview' && maskRefs) {
      const H = (topWin.innerWidth || 1024) <= 640 ? 260 : 460;
      const p = Math.min(1, Math.max(0, y / (H - 24)));
      maskRefs.frame.style.height = Math.max(0, Math.round(H * (1 - p))) + 'px';
      maskRefs.frame.style.clipPath = 'inset(0 0 ' + (p * 100).toFixed(1) + '% 0)';
      maskRefs.frame.style.opacity = String(Math.max(0, 1 - p * 1.15).toFixed(2));
      if (root.getAttribute('data-gz-reduced') !== 'true') {
        maskRefs.img.style.transform = 'scale(' + (1 + p * 0.08).toFixed(3) + ') translate3d(0,' + (-p * 24).toFixed(1) + 'px,0)';
        maskRefs.info.style.opacity = String(Math.max(0, 1 - p * 2.2).toFixed(2));
      }
    }
  }
  vp.addEventListener('scroll', onScroll, { passive: true });

  /* ─── 物理三段切页（受压左推 350ms → 留白 90ms → 顶部弹簧弹落 520ms） ─── */
  function clearTabTimers() { state.tabTimers.forEach((id) => topWin.clearTimeout(id)); state.tabTimers = []; }
  function highlightTabs(target) {
    root.querySelectorAll('[data-gz-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.gzTab === target));
  }
  function switchTab(target, fromDock) {
    if (target === state.activeTab) return;
    clearTabTimers();
    const outEl = viewEls[state.activeTab];
    const inEl = viewEls[target];
    if (!inEl) return;
    state.activeTab = target;
    highlightTabs(target);
    if (fromDock) { state.dockPinned = true; syncDock(true); }
    else if (target === 'overview') { state.dockPinned = false; }

    const maskOffset = (topWin.innerWidth || 1024) <= 640 ? 265 : 465;
    const reduced = root.getAttribute('data-gz-reduced') === 'true';
    if (reduced || !outEl) {
      Object.values(viewEls).forEach((v) => { v.classList.remove('is-squash-out', 'is-drop-in'); v.hidden = v !== inEl; });
      inEl.querySelectorAll('.gz-reveal').forEach((r) => r.classList.add('is-in'));
      vp.scrollTop = (target === 'overview' && fromDock) ? maskOffset : 0;
      onScroll();
      return;
    }
    Object.values(viewEls).forEach((v) => v.classList.remove('is-squash-out', 'is-drop-in'));
    outEl.classList.add('is-squash-out');
    state.tabTimers.push(topWin.setTimeout(() => { outEl.classList.remove('is-squash-out'); outEl.hidden = true; }, 360));
    state.tabTimers.push(topWin.setTimeout(() => {
      inEl.hidden = false;
      inEl.querySelectorAll('.gz-reveal').forEach((r) => r.classList.add('is-in'));
      vp.scrollTop = (target === 'overview' && fromDock) ? maskOffset : 0;
      onScroll();
      inEl.classList.add('is-drop-in');
      state.tabTimers.push(topWin.setTimeout(() => inEl.classList.remove('is-drop-in'), 660));
    }, 450));
  }

  /* ─── 四仪数据动态组装（左侧正红细条抽屉） ─── */
  function buildHotspotSpecs(sd) {
    const id = sd.身份 || {};
    const cult = sd.修为 || {};
    const gus = records(sd.持有蛊虫);
    const kms = records(sd.杀招);
    const isFY = String(sd.线路 || '').includes('方源');
    const cq = (sd.方源线 && sd.方源线.春秋蝉状态) || {};
    const activeGus = gus.filter((g) => !/休眠|沉眠|封印/.test(String((g.value && g.value.状态) || '活跃')));
    const firstKill = kms[0];

    return {
      aperture: {
        label: '窍',
        title: ((sd.窍藏 && sd.窍藏.类型) || '空窍') + ' · ' + (cult.真元 || '真元遥测'),
        cells: [
          { v: fmt(cult.真元余量, '100%'), k: '真元余量' },
          { v: fmt(cult.仙元储备, '无'), k: '仙元储备' },
          { v: fmt(cult.特殊能源, '无'), k: '二创/特殊能源' },
          { v: fmt(cult.伤势与状态, '完好'), k: '伤势与状态' },
        ],
      },
      vital: {
        label: isFY ? '蝉' : '本',
        title: isFY ? '春秋蝉 · 六转宙道' : ('本命蛊 · ' + fmt(id.本命蛊, '未炼化')),
        cells: isFY ? [
          { v: fmt(cq.状态, '沉眠恢复'), k: '当前状态' },
          { v: (cq.恢复度 ?? 0) + '%', k: '恢复进度' },
          { v: fmt(cq.天意侵蚀, '未察觉'), k: '天意侵蚀' },
          { v: fmt(cq.本命化, '否'), k: '平炼本命' },
        ] : [
          { v: fmt(id.本命蛊, '无'), k: '本命蛊' },
          { v: fmt(id.资质, '—'), k: '空窍资质' },
          { v: fmt(id.体质, '无'), k: '特殊体质' },
          { v: fmt(id.天外之魔, '本地人'), k: '天外之魔' },
        ],
      },
      gu: {
        label: '蛊',
        title: `持有蛊虫 · 共 ${gus.length} 只（活跃 ${activeGus.length}）`,
        cells: gus.slice(0, 4).map((g) => ({
          v: g.key,
          k: [g.value && g.value.转数, (g.value && g.value.状态) || '活跃'].filter(Boolean).join(' · '),
        })).concat(gus.length ? [] : [{ v: '空窍尚空', k: '未持有蛊虫' }]),
      },
      kill: {
        label: '招',
        title: firstKill ? ('杀招 · ' + firstKill.key) : '招牌杀招（未习得）',
        cells: firstKill ? [
          { v: (firstKill.value && firstKill.value.形态) || '完整', k: '形态' },
          { v: (firstKill.value && firstKill.value.流派) || '—', k: '流派' },
          { v: fmt(firstKill.value && firstKill.value.消耗, '真元'), k: '真元消耗' },
          { v: fmt(firstKill.value && firstKill.value.破绽, '—'), k: '破绽提示' },
        ] : [{ v: '暂无杀招', k: '等待构筑推演' }, { v: String(kms.length), k: '已录数量' }],
      },
    };
  }

  /* ─── 渲染分区 1：命盘中枢 ─── */
  function renderOverview(sd) {
    const v = viewEls.overview;
    v.replaceChildren();
    const id = sd.身份 || {}, cult = sd.修为 || {}, stage = sd.剧情阶段 || {}, place = sd.时间地点 || {}, res = sd.资源 || {};
    const gus = records(sd.持有蛊虫);
    const av = resolveAvatars(sd);

    // 1. Nirvana 全幅头像遮罩
    const spacer = el('div', 'gz-mask-spacer gz-pitem'); spacer.style.setProperty('--pi', '0');
    const frame = el('div', 'gz-mask-frame');
    const mImg = el('img', 'gz-mask-img'); mImg.src = av.mask; mImg.alt = (id.姓名 || '角色') + '头像遮罩';
    const grad = el('div', 'gz-mask-grad');
    const info = el('div', 'gz-mask-info');
    const infoL = el('div');
    infoL.appendChild(el('h2', 'gz-mask-name', id.姓名 || '未建档蛊师'));
    const pills = el('div', 'gz-mask-pills');
    [
      sd.线路,
      present(id.化名) ? ('化名 · ' + id.化名) : '',
      [cult.境界, cult.小境界].filter(present).join(''),
      [place.所在区域, place.当前地点].filter(present).join(' · '),
    ].filter(present).forEach((t) => pills.appendChild(el('span', 'gz-mask-pill', t)));
    infoL.appendChild(pills);
    info.appendChild(infoL);
    info.appendChild(el('span', 'gz-mask-pill', '下滑收起顶栏，底部浮现扁圆导航 ⇣'));
    frame.appendChild(mImg); frame.appendChild(grad); frame.appendChild(info);
    spacer.appendChild(frame);
    v.appendChild(spacer);
    maskRefs = { frame, img: mImg, info };

    // 2. 主体银白工作台
    const body = el('div', 'gz-panel-body');
    const dash = el('section', 'gz-studio-dash gz-reveal');

    // 左栏：核心读数 + 空窍蛊虫遥测表
    const colL = el('div', 'gz-dash-col gz-pitem'); colL.style.setProperty('--pi', '1');
    const tele = el('div', 'gz-tele');
    tele.appendChild(el('div', 'gz-sub', '当前修为、真元与阶段档案'));
    const digits = el('div', 'gz-tele-digits');
    [
      [fmt(cult.境界, '无'), fmt(cult.小境界, '')],
      [fmt(cult.真元余量, '100%'), '真元'],
      [String(stage.天数 ?? 1), '天'],
    ].forEach(([n, u]) => {
      const sp = el('span');
      sp.appendChild(el('span', 'gz-tele-num', n));
      if (u) sp.appendChild(el('span', 'gz-tele-unit', u));
      digits.appendChild(sp);
    });
    tele.appendChild(digits);

    const metaGrid = el('div', 'gz-tele-meta');
    [
      ['生命层次', cult.生命层次 || '凡人'],
      ['本命蛊', id.本命蛊 || '无'],
      ['资质', id.资质 || '—'],
      ['主修流派', id.流派 || '—'],
      ['伤势状态', cult.伤势与状态 || '完好'],
      ['特殊能源', cult.特殊能源 || '无'],
    ].forEach(([k, val]) => {
      const kv = el('div', 'gz-tele-kv');
      kv.appendChild(el('span', '', k));
      kv.appendChild(el('b', '', fmt(val)));
      metaGrid.appendChild(kv);
    });
    tele.appendChild(metaGrid);
    colL.appendChild(tele);

    const tblCard = el('div', 'gz-glass-card');
    const tblTop = el('div'); tblTop.style.display = 'flex'; tblTop.style.justifyContent = 'space-between'; tblTop.style.alignItems = 'center';
    tblTop.appendChild(el('strong', '', '空窍蛊虫遥测'));
    tblTop.appendChild(el('span', 'gz-sub', `共 ${gus.length} 只`));
    tblCard.appendChild(tblTop);
    const tbl = el('table', 'gz-mini-tbl');
    const thead = el('thead');
    const htr = el('tr');
    ['蛊名', '转数', '道系', '状态'].forEach((h) => htr.appendChild(el('th', '', h)));
    thead.appendChild(htr); tbl.appendChild(thead);
    const tbody = el('tbody');
    if (gus.length) {
      gus.slice(0, 7).forEach((g) => {
        const tr = el('tr');
        const st = (g.value && g.value.状态) || '活跃';
        tr.appendChild(el('td', '', g.key));
        tr.appendChild(el('td', '', (g.value && g.value.转数) || '—'));
        tr.appendChild(el('td', '', (g.value && (g.value.流派 || g.value.道系)) || '—'));
        const tdSt = el('td', bugStatusTone(st) ? 'gz-val-red' : '', st);
        tr.appendChild(tdSt);
        tbody.appendChild(tr);
      });
    } else {
      const tr = el('tr'); const td = el('td', 'gz-sub', '空窍暂无登记蛊虫'); td.colSpan = 4; tr.appendChild(td); tbody.appendChild(tr);
    }
    tbl.appendChild(tbody);
    tblCard.appendChild(tbl);
    colL.appendChild(tblCard);
    dash.appendChild(colL);

    // 中栏：玩家/默认立绘（随本地/Persona 头像双同步柔边融底） + 左侧信号正红细长条收纳四仪
    const colC = el('div', 'gz-center-stage gz-pitem'); colC.style.setProperty('--pi', '2');
    const fig = el('img', 'gz-center-figure' + (av.isCustom ? ' is-custom-avatar' : ''));
    fig.src = av.center;
    fig.alt = (id.姓名 || '主角') + '中枢主视觉';
    colC.appendChild(fig);

    const hotspots = buildHotspotSpecs(sd);
    const railDock = el('div', 'gz-rail-dock' + (state.railOpen ? ' is-open' : ''));
    const railBar = el('button', 'gz-rail-bar');
    railBar.type = 'button';
    railBar.setAttribute('aria-expanded', String(state.railOpen));
    railBar.setAttribute('aria-label', '展开或收起空窍四仪状态条');
    railBar.appendChild(el('span', 'gz-rail-dot'));
    railBar.appendChild(el('span', 'gz-rail-arrow', '▸'));
    railBar.appendChild(el('span', 'gz-rail-dot'));
    railDock.appendChild(railBar);
    railDock.appendChild(el('span', 'gz-rail-tip', '点正红细条 · 向右弹出四仪 ▸'));

    const tray = el('div', 'gz-rail-tray');
    const tHead = el('div'); tHead.style.display = 'flex'; tHead.style.justifyContent = 'space-between'; tHead.style.alignItems = 'center';
    const tTitle = el('strong', '', ''); tTitle.style.fontSize = '12px';
    const tClose = el('button', 'gz-btn', '收起'); tClose.type = 'button'; tClose.style.minHeight = '24px'; tClose.style.padding = '1px 8px'; tClose.style.fontSize = '11px';
    tHead.appendChild(tTitle); tHead.appendChild(tClose);
    const tTabs = el('div', 'gz-rail-tabs');
    const tGrid = el('div', 'gz-pop-grid');

    function renderRailTab(key) {
      state.railKey = hotspots[key] ? key : 'aperture';
      const spec = hotspots[state.railKey];
      tTitle.textContent = spec.title;
      Array.from(tTabs.children).forEach((b) => b.classList.toggle('is-active', b.dataset.rk === state.railKey));
      tGrid.replaceChildren();
      spec.cells.forEach((c) => {
        const cell = el('div', 'gz-pop-cell');
        cell.appendChild(el('b', '', c.v));
        cell.appendChild(el('span', '', c.k));
        tGrid.appendChild(cell);
      });
    }
    Object.entries(hotspots).forEach(([k, sp]) => {
      const b = el('button', 'gz-rail-tab', sp.label);
      b.type = 'button'; b.dataset.rk = k;
      b.addEventListener('click', () => renderRailTab(k));
      tTabs.appendChild(b);
    });
    renderRailTab(state.railKey);
    tray.appendChild(tHead); tray.appendChild(tTabs); tray.appendChild(tGrid);
    railDock.appendChild(tray);

    function toggleRail(open) {
      state.railOpen = open;
      railDock.classList.toggle('is-open', open);
      railBar.setAttribute('aria-expanded', String(open));
    }
    railBar.addEventListener('click', () => toggleRail(!state.railOpen));
    tClose.addEventListener('click', () => toggleRail(false));
    colC.appendChild(railDock);
    dash.appendChild(colC);

    // 右栏：空窍真元环形表 + 资源/特殊能源仪表
    const colR = el('div', 'gz-dash-col gz-pitem'); colR.style.setProperty('--pi', '3');
    const pct = parseEssencePct(cult.真元余量);
    const g1 = el('div', 'gz-glass-card');
    const g1Top = el('div'); g1Top.style.display = 'flex'; g1Top.style.justifyContent = 'space-between'; g1Top.style.alignItems = 'center';
    g1Top.appendChild(el('strong', '', '空窍真元与能源状态'));
    g1Top.appendChild(el('span', 'gz-pill-tag', cult.真元 || cult.仙元 || '空窍'));
    g1.appendChild(g1Top);

    const g1Row = el('div'); g1Row.style.display = 'flex'; g1Row.style.justifyContent = 'space-between'; g1Row.style.alignItems = 'center'; g1Row.style.gap = '12px';
    const g1L = el('div');
    const bigPct = el('div', '', fmt(cult.真元余量, pct + '%')); bigPct.style.fontSize = '26px'; bigPct.style.fontWeight = '500';
    g1L.appendChild(bigPct);
    g1L.appendChild(el('div', 'gz-sub', '仙元储备：' + fmt(cult.仙元储备, '无')));
    if (present(cult.特殊能源) && cult.特殊能源 !== '无') {
      const spTag = el('span', 'gz-pill-tag is-red', '特殊能源：' + cult.特殊能源);
      spTag.style.marginTop = '6px';
      g1L.appendChild(spTag);
    }
    const svgNS = 'http://www.w3.org/2000/svg';
    const ring = doc.createElementNS(svgNS, 'svg');
    ring.setAttribute('viewBox', '0 0 80 80'); ring.style.width = '72px'; ring.style.height = '72px'; ring.style.flex = '0 0 auto';
    const cBg = doc.createElementNS(svgNS, 'circle');
    cBg.setAttribute('cx', '40'); cBg.setAttribute('cy', '40'); cBg.setAttribute('r', '32');
    cBg.setAttribute('fill', 'none'); cBg.setAttribute('stroke', '#dce2e7'); cBg.setAttribute('stroke-width', '5');
    const cFg = doc.createElementNS(svgNS, 'circle');
    cFg.setAttribute('cx', '40'); cFg.setAttribute('cy', '40'); cFg.setAttribute('r', '32');
    cFg.setAttribute('fill', 'none'); cFg.setAttribute('stroke', '#111318'); cFg.setAttribute('stroke-width', '5');
    cFg.setAttribute('stroke-dasharray', '201');
    cFg.setAttribute('stroke-dashoffset', String(Math.round(201 * (1 - pct / 100))));
    cFg.setAttribute('stroke-linecap', 'round'); cFg.setAttribute('transform', 'rotate(-90 40 40)');
    const cDot = doc.createElementNS(svgNS, 'circle');
    cDot.setAttribute('cx', '40'); cDot.setAttribute('cy', '8'); cDot.setAttribute('r', '3.5'); cDot.setAttribute('fill', '#e01e2b');
    ring.appendChild(cBg); ring.appendChild(cFg); ring.appendChild(cDot);
    g1Row.appendChild(g1L); g1Row.appendChild(ring);
    g1.appendChild(g1Row);
    colR.appendChild(g1);

    const g2 = el('div', 'gz-glass-card');
    const g2Top = el('div'); g2Top.style.display = 'flex'; g2Top.style.justifyContent = 'space-between'; g2Top.style.alignItems = 'center';
    g2Top.appendChild(el('strong', '', '元石、仙元石与战力定位'));
    g2Top.appendChild(el('span', 'gz-pill-tag is-red', state.isLatest ? '实时账目' : '历史快照'));
    g2.appendChild(g2Top);
    const bigRes = el('div', '', String(res.元石 ?? 0) + ' 元石'); bigRes.style.fontSize = '24px'; bigRes.style.fontWeight = '500';
    g2.appendChild(bigRes);
    g2.appendChild(el('div', 'gz-sub', `仙元石 ${res.仙元石 ?? 0} · ${fmt(cult.战力评估, '战力待定')}`));
    const waves = el('div', 'gz-wave-bars');
    [34, 52, 80, 46, 68, 92, 38, 60, 74, 48, 64, 44, 86, 56].forEach((h, i) => {
      const b = el('span', 'gz-wave-bar' + ([2, 5, 8, 12].includes(i) ? ' is-red' : ([4, 10].includes(i) ? ' is-dark' : '')));
      b.style.height = h + '%';
      waves.appendChild(b);
    });
    g2.appendChild(waves);
    colR.appendChild(g2);
    dash.appendChild(colR);
    body.appendChild(dash);

    // 流派境界 + 快捷行动
    const ins = records(sd.流派境界);
    const sec2 = el('section', 'gz-glass-card gz-reveal gz-pitem'); sec2.style.setProperty('--pi', '4');
    const s2Top = el('div'); s2Top.style.display = 'flex'; s2Top.style.justifyContent = 'space-between'; s2Top.style.flexWrap = 'wrap'; s2Top.style.gap = '8px';
    s2Top.appendChild(el('strong', '', '流派境界与快捷行动'));
    s2Top.appendChild(el('span', 'gz-sub', '当前阶段：' + fmt(stage.当前阶段, '01_卷1上·重生蛰伏')));
    sec2.appendChild(s2Top);
    if (ins.length) {
      const g4 = el('div', 'gz-grid-4');
      ins.forEach((it) => {
        const p = el('div', 'gz-metric-pill');
        const vEl = el('strong', '', fmt(it.value)); vEl.style.fontSize = '18px';
        p.appendChild(vEl); p.appendChild(el('span', 'gz-sub', it.key));
        g4.appendChild(p);
      });
      sec2.appendChild(g4);
    }
    const qStrip = el('div', 'gz-quick-strip');
    QUICK_ACTIONS.forEach(([label, text]) => {
      const qb = el('button', 'gz-btn', label); qb.type = 'button';
      qb.addEventListener('click', () => { appendToHostInput(doc, text, toast); close(); });
      qStrip.appendChild(qb);
    });
    sec2.appendChild(qStrip);
    body.appendChild(sec2);

    v.appendChild(body);
    bindReveals(v);
  }

  /* ─── 渲染分区 2：空窍蛊藏（完整空窍、蛊虫状态、杀招核验推演、道痕与资源） ─── */
  function renderAperture(sd) {
    const v = viewEls.aperture; v.replaceChildren();
    const body = el('div', 'gz-panel-body');
    const cult = sd.修为 || {}, ap = sd.窍藏 || {}, gus = records(sd.持有蛊虫), kms = records(sd.杀招), marks = records(ap.道痕);

    const headCard = el('section', 'gz-glass-card gz-pitem'); headCard.style.setProperty('--pi', '0');
    const top = el('div'); top.style.display = 'flex'; top.style.justifyContent = 'space-between'; top.style.flexWrap = 'wrap'; top.style.gap = '8px';
    top.appendChild(el('strong', '', `${ap.类型 || '空窍'}概况 · ${fmt(ap.概况, '凡人空窍')}`));
    top.appendChild(el('span', 'gz-pill-tag', `真元 ${fmt(cult.真元余量, '100%')} · 仙元 ${fmt(cult.仙元储备, '无')}`));
    headCard.appendChild(top);
    if (present(cult.特殊能源) && cult.特殊能源 !== '无') {
      headCard.appendChild(el('div', 'gz-pill-tag is-red', '特殊/二创能源：' + cult.特殊能源));
    }
    body.appendChild(headCard);

    // 蛊虫列表
    const gGrid = el('div', 'gz-grid-2');
    if (gus.length) {
      gus.forEach((g, idx) => {
        const val = g.value && typeof g.value === 'object' ? g.value : {};
        const st = val.状态 || '活跃';
        const card = el('article', 'gz-glass-card gz-pitem'); card.style.setProperty('--pi', String(Math.min(6, idx + 1)));
        const h = el('div'); h.style.display = 'flex'; h.style.justifyContent = 'space-between'; h.style.alignItems = 'center'; h.style.gap = '8px';
        h.appendChild(el('strong', '', g.key));
        h.appendChild(el('span', 'gz-pill-tag ' + bugStatusTone(st), st));
        card.appendChild(h);
        card.appendChild(el('div', 'gz-sub', [val.转数, val.流派 || val.道系, val.类型, val.定位, val.存放 ? ('存放：' + val.存放) : ''].filter(present).join(' · ')));
        if (present(val.能力)) card.appendChild(el('div', '', val.能力));
        if (present(val.代价)) card.appendChild(el('div', 'gz-sub', '代价：' + val.代价));
        gGrid.appendChild(card);
      });
    } else {
      gGrid.appendChild(el('div', 'gz-glass-card gz-sub', '当前空窍尚无登记蛊虫。'));
    }
    body.appendChild(gGrid);

    // 杀招列表（支持一键写入输入框推演）
    if (kms.length) {
      const kSec = el('section', 'gz-glass-card gz-pitem'); kSec.style.setProperty('--pi', '5');
      kSec.appendChild(el('strong', '', `已录杀招（${kms.length} 式 · 核心蛊核验）`));
      const kGrid = el('div', 'gz-grid-2');
      kms.forEach((km) => {
        const val = km.value && typeof km.value === 'object' ? km.value : {};
        const isRes = val.形态 === '残方';
        const card = el('article', 'gz-glass-card'); card.style.padding = '14px 16px';
        const h = el('div'); h.style.display = 'flex'; h.style.justifyContent = 'space-between'; h.style.alignItems = 'center';
        h.appendChild(el('strong', '', km.key));
        h.appendChild(el('span', 'gz-pill-tag' + (isRes ? ' is-dormant' : ''), isRes ? '残方' : '可推演'));
        card.appendChild(h);
        const coreGu = val.核心蛊 || val.构成蛊虫 || '';
        card.appendChild(el('div', 'gz-sub', [val.流派, coreGu ? ('核心：' + coreGu) : '', val.消耗 ? ('消耗：' + val.消耗) : ''].filter(present).join(' · ')));
        if (present(val.效果)) card.appendChild(el('div', '', val.效果));
        if (present(val.破绽)) card.appendChild(el('div', 'gz-sub', '破绽：' + val.破绽));
        if (!isRes) {
          const useBtn = el('button', 'gz-btn is-red', '推演此招');
          useBtn.type = 'button'; useBtn.style.minHeight = '28px'; useBtn.style.justifySelf = 'start';
          useBtn.addEventListener('click', () => {
            appendToHostInput(doc, `我心念一动，催动「${coreGu || '诸蛊'}」施展杀招「${km.key}」——${val.效果 || ''}。`, toast);
            close();
          });
          card.appendChild(useBtn);
        }
        kGrid.appendChild(card);
      });
      kSec.appendChild(kGrid);
      body.appendChild(kSec);
    }

    if (marks.length) {
      const mSec = el('section', 'gz-glass-card gz-pitem'); mSec.style.setProperty('--pi', '6');
      mSec.appendChild(el('strong', '', '道痕底蕴'));
      const g4 = el('div', 'gz-grid-4');
      marks.forEach((m) => {
        const p = el('div', 'gz-metric-pill');
        p.appendChild(el('strong', '', fmt(m.value)));
        p.appendChild(el('span', 'gz-sub', m.key));
        g4.appendChild(p);
      });
      mSec.appendChild(g4);
      body.appendChild(mSec);
    }
    v.appendChild(body);
  }

  /* ─── 渲染分区 3：因缘与心声（C1 关系分栏 + 必显字符串/对象心声 + C1 空窍情报迷雾） ─── */
  function renderRel(sd) {
    const v = viewEls.rel; v.replaceChildren();
    const body = el('div', 'gz-panel-body');
    const rels = records(sd.关键关系);
    const isFY = String(sd.线路 || '').includes('方源');

    if (rels.length) {
      rels.forEach((r, idx) => {
        const val = r.value && typeof r.value === 'object' ? r.value : {};
        const card = el('section', 'gz-glass-card gz-pitem'); card.style.setProperty('--pi', String(Math.min(6, idx)));
        const head = el('div'); head.style.display = 'flex'; head.style.justifyContent = 'space-between'; head.style.flexWrap = 'wrap'; head.style.gap = '8px';
        const hL = el('div');
        hL.appendChild(el('strong', '', r.key));
        const subMeta = [val.修为, val.外貌特征, val.立场].filter(present).join(' · ');
        if (subMeta) {
          const sp = el('span', 'gz-sub', '　' + subMeta);
          hL.appendChild(sp);
        }
        const hR = el('div'); hR.style.display = 'flex'; hR.style.gap = '8px'; hR.style.alignItems = 'center';
        hR.appendChild(el('span', 'gz-pill-tag', val.情报等级 || '关系档案'));
        const kbBtn = el('button', 'gz-btn', '查人物志');
        kbBtn.type = 'button'; kbBtn.style.minHeight = '28px'; kbBtn.style.padding = '2px 10px';
        kbBtn.addEventListener('click', () => kb.open('chars', kbBtn, r.key));
        hR.appendChild(kbBtn);
        head.appendChild(hL); head.appendChild(hR);
        card.appendChild(head);

        const g2 = el('div', 'gz-grid-2');
        const left = el('div'); left.style.display = 'grid'; left.style.gap = '8px'; left.style.alignContent = 'start';
        const playerRel = [val.对玩家关系 || val.关系, present(val.对玩家好感) ? ('好感 ' + val.对玩家好感) : ''].filter(present).join(' · ') || '未记录';
        const r1 = el('div'); r1.appendChild(el('strong', '', '对玩家关系：')); r1.appendChild(doc.createTextNode(playerRel));
        left.appendChild(r1);
        if (present(val.对他人关系)) {
          const r2 = el('div'); r2.appendChild(el('strong', '', '对原著他人：')); r2.appendChild(doc.createTextNode(fmt(val.对他人关系)));
          left.appendChild(r2);
        }
        const voiceTxt = extractVoiceText(val.心声);
        const vq = el('blockquote', 'gz-voice-box');
        vq.appendChild(el('strong', '', '人物心声：'));
        vq.appendChild(doc.createTextNode(voiceTxt || '本回合尚未吐露心声'));
        left.appendChild(vq);

        const fog = el('div', 'gz-fog-box');
        fog.appendChild(el('strong', '', '空窍内情况（C1 情报迷雾）'));
        const apInfo = val.空窍情况 && typeof val.空窍情况 === 'object' ? val.空窍情况 : null;
        if (apInfo) {
          fog.appendChild(el('div', '', '真元余量：' + fmt(apInfo.真元余量, '未知（?）')));
          const knownGu = Array.isArray(apInfo.已知蛊虫) ? apInfo.已知蛊虫.join('、') : fmt(apInfo.已知蛊虫, '未知（?）');
          fog.appendChild(el('div', '', '已知蛊虫：' + (knownGu || '未知（?）')));
          fog.appendChild(el('div', '', '未暴露底牌：' + fmt(apInfo.未暴露底牌, '未知（?）')));
        } else {
          fog.appendChild(el('div', '', '尚未交手或探查，空窍细节均保留「未知（?）」。'));
        }
        g2.appendChild(left); g2.appendChild(fog);
        card.appendChild(g2);
        body.appendChild(card);
      });
    } else {
      body.appendChild(el('div', 'gz-glass-card gz-sub', '暂无登记关键关系。'));
    }

    // 线路专属状态块：原创线显示方源动态（含阶段目标销账）；方源线显示春秋蝉与天意宿命
    if (!isFY && sd.方源动态) {
      const fy = sd.方源动态;
      const fCard = el('section', 'gz-glass-card gz-pitem'); fCard.style.setProperty('--pi', '6');
      fCard.appendChild(el('strong', '', '暗线 NPC · 方源动态（与玩家严格分轨）'));
      const g4 = el('div', 'gz-grid-4');
      [
        ['当前位置', fy.位置 || '暗中行进'],
        ['公开马甲', fy.伪装身份 || '古月方源'],
        ['当期修为', fy.修为 || '—'],
        ['敌对 / 情报', `${fy.敌对度 ?? 0} / ${fy.掌握玩家情报量 ?? 0}`],
      ].forEach(([k, val]) => {
        const p = el('div', 'gz-metric-pill');
        p.appendChild(el('strong', '', fmt(val)));
        p.appendChild(el('span', 'gz-sub', k));
        g4.appendChild(p);
      });
      fCard.appendChild(g4);
      if (present(fy.阶段目标状态)) {
        fCard.appendChild(el('div', 'gz-voice-box', '阶段目标销账：' + fy.阶段目标状态));
      }
      body.appendChild(fCard);
    } else if (isFY && sd.方源线) {
      const cq = sd.方源线.春秋蝉状态 || {}, ty = sd.方源线.天意与宿命 || {};
      const fCard = el('section', 'gz-glass-card gz-pitem'); fCard.style.setProperty('--pi', '6');
      fCard.appendChild(el('strong', '', '方源线专属 · 春秋蝉与天意宿命'));
      const g4 = el('div', 'gz-grid-4');
      [
        ['春秋蝉状态', cq.状态 || '沉眠恢复'],
        ['恢复进度', (cq.恢复度 ?? 0) + '%'],
        ['天意盯防度', (ty.天意盯防度 ?? 0) + '%'],
        ['宿命 / 光阴', `${ty.宿命蛊 || '完好'} · ${ty.光阴长河 || '平静'}`],
      ].forEach(([k, val]) => {
        const p = el('div', 'gz-metric-pill');
        p.appendChild(el('strong', '', fmt(val)));
        p.appendChild(el('span', 'gz-sub', k));
        g4.appendChild(p);
      });
      fCard.appendChild(g4);
      body.appendChild(fCard);
    }
    v.appendChild(body);
  }

  /* ─── 渲染分区 4：行迹任务 + 近期事件 + V5.5→V6.0 迁移检查 ─── */
  function renderEvents(sd) {
    const v = viewEls.events; v.replaceChildren();
    const body = el('div', 'gz-panel-body');
    const task = sd.任务 || {}, curT = records(task.当前任务), histT = records(task.任务记录), evs = records(sd.近期事件);

    const tCard = el('section', 'gz-glass-card gz-pitem'); tCard.style.setProperty('--pi', '0');
    tCard.appendChild(el('strong', '', '当前任务与已销账归档'));
    const g2 = el('div', 'gz-grid-2');
    const boxCur = el('div', 'gz-glass-card'); boxCur.style.padding = '14px 16px';
    boxCur.appendChild(el('strong', '', '进行中任务'));
    if (curT.length) curT.forEach((t) => boxCur.appendChild(el('div', 'gz-sub', `${t.key}：${fmt(t.value)}`)));
    else boxCur.appendChild(el('div', 'gz-sub', '当前暂无挂起任务。'));

    const boxHist = el('div', 'gz-glass-card'); boxHist.style.padding = '14px 16px';
    boxHist.appendChild(el('strong', '', '已销账 / 归档里程碑'));
    if (histT.length) histT.forEach((t) => boxHist.appendChild(el('div', 'gz-sub', `${t.key}：${fmt(t.value)}`)));
    else boxHist.appendChild(el('div', 'gz-sub', '暂无已归档任务。'));
    g2.appendChild(boxCur); g2.appendChild(boxHist);
    tCard.appendChild(g2);
    body.appendChild(tCard);

    const eCard = el('section', 'gz-glass-card gz-pitem'); eCard.style.setProperty('--pi', '1');
    eCard.appendChild(el('strong', '', `近期重大事件（${evs.length}）`));
    if (evs.length) evs.forEach((e) => eCard.appendChild(el('div', 'gz-voice-box', `${e.key}：${fmt(e.value)}`)));
    else eCard.appendChild(el('div', 'gz-sub', '暂无登记近期事件。'));
    body.appendChild(eCard);

    // 旧档版本检查提示
    const ver = sd._变量版本 || '未知旧版';
    if (ver !== VERSION) {
      const mCard = el('section', 'gz-glass-card gz-pitem'); mCard.style.setProperty('--pi', '2');
      mCard.appendChild(el('strong', '', `检测到旧版变量快照（${ver} → ${VERSION}）`));
      mCard.appendChild(el('div', 'gz-sub', 'V6 面板已自动兼容旧档缺省字段，不会报错丢失数据。若在最新楼层游玩，下一回合 AI 会自动按 V6 协议补齐空窍真元与 NPC 关系分栏。'));
      body.appendChild(mCard);
    }
    v.appendChild(body);
  }

  function revealVisible(container) {
    if (!container) return;
    const els = Array.from(container.querySelectorAll('.gz-reveal:not(.is-in)'));
    if (!els.length) return;
    const vh = topWin.innerHeight || 900;
    els.forEach((n) => {
      const r = n.getBoundingClientRect();
      if (r.top < vh + 220 || r.height === 0) n.classList.add('is-in');
    });
  }

  function bindReveals(container) {
    const els = Array.from(container.querySelectorAll('.gz-reveal'));
    const IO = topWin.IntersectionObserver;
    if (!IO || root.getAttribute('data-gz-reduced') === 'true') {
      els.forEach((n) => n.classList.add('is-in'));
      return;
    }
    const io = new IO((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { root: vp, threshold: 0.02, rootMargin: '120px 0px' });
    els.forEach((n) => io.observe(n));
    revealVisible(container);
  }

  function renderAll() {
    const sd = state.data || {};
    avResetBtn.hidden = !readCustomAvatar();
    renderOverview(sd);
    renderAperture(sd);
    renderRel(sd);
    renderEvents(sd);
    onScroll();
  }

  avFileInput.addEventListener('change', () => {
    const f = avFileInput.files && avFileInput.files[0];
    if (!f) return;
    if (f.size > 4 * 1024 * 1024) { toast('图片超过 4MB，请压缩后重试', true); return; }
    const reader = new FileReader();
    reader.onload = () => {
      if (saveCustomAvatar(String(reader.result))) {
        renderAll();
        toast('头像已同步更新到顶部遮罩与中枢立绘');
      } else {
        toast('本地存储空间不足，暂未能保存头像', true);
      }
    };
    reader.readAsDataURL(f);
  });

  function onKeydown(e) {
    if (e.key === 'Escape') {
      setMega(false);
      kb.close();
      close();
    }
  }
  doc.addEventListener('keydown', onKeydown);

  function open(tab = 'overview', payload = null) {
    fetchLiveData(payload);
    if (tab === 'kb') {
      kb.open((payload && payload.cat) || 'chars', (payload && payload.triggerEl) || null, (payload && payload.charId) || null, payload && payload.onPickItem);
      return;
    }
    state.activeTab = TABS.some(([id]) => id === tab) ? tab : 'overview';
    state.dockPinned = state.activeTab !== 'overview';
    highlightTabs(state.activeTab);
    Object.entries(viewEls).forEach(([id, v]) => { v.hidden = id !== state.activeTab; v.classList.remove('is-squash-out', 'is-drop-in'); });
    vp.scrollTop = 0;
    renderAll();
    try {
      if (!shell.open && typeof shell.showModal === 'function') shell.showModal();
    } catch (_) {}
    if (toastEl.parentNode !== shell) shell.appendChild(toastEl);
    shell.classList.add('is-open');
    syncShellRect();
    bindShellSync();
    vp.scrollTop = 0;
    onScroll();
    syncDock(state.dockPinned);
    // 顶层窗口打开后立即显影首屏及近屏模块（绝不因隐藏子框 IntersectionObserver 失效而留白！）
    topWin.requestAnimationFrame(() => {
      syncShellRect();
      const curView = viewEls[state.activeTab];
      if (curView) curView.querySelectorAll('.gz-reveal').forEach((n) => n.classList.add('is-in'));
      onScroll();
    });
    if (shellSyncTimer) topWin.clearTimeout(shellSyncTimer);
    shellSyncTimer = topWin.setTimeout(syncShellRect, 140);
  }

  function close() {
    setMega(false);
    shell.classList.remove('is-open');
    shell.style.removeProperty('display');
    unbindShellSync();
    if (shellSyncTimer) { topWin.clearTimeout(shellSyncTimer); shellSyncTimer = 0; }
    try { if (shell.open && typeof shell.close === 'function') shell.close(); } catch (_) {}
    if (toastEl.parentNode !== root) root.appendChild(toastEl);
  }

  function destroy() {
    state.destroyed = true;
    unbindShellSync();
    if (shellSyncTimer) { topWin.clearTimeout(shellSyncTimer); shellSyncTimer = 0; }
    clearTabTimers();
    clearTimeout(state.toastTimer);
    doc.removeEventListener('keydown', onKeydown);
    try { if (shell.open && typeof shell.close === 'function') shell.close(); } catch (_) {}
    kb.destroy();
    root.remove();
    if (topWin.__GZ_V6_PANEL__ === api) delete topWin.__GZ_V6_PANEL__;
  }

  const api = { version: VERSION, open, close, openKb: kb.open, refresh(p) { fetchLiveData(p); renderAll(); }, destroy };
  topWin.__GZ_V6_PANEL__ = api;
  return api;
}
