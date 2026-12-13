/**
 * 《蛊真人 V6.0》外置单例全屏大面板「命簿·全卷」 (panel.mjs)
 * - 桌面端 (>560px) 经 Tavern Helper 版本锁定远程 import() 挂载
 * - 严格遵守 DESIGN.md：.gz-v6-root 隔离、禁 scrollIntoView、零未消毒 innerHTML、双处头像同步、
 *   底部扁圆悬浮栏、挤压左推留白顶落切页、左侧正红细条四仪抽屉、iOS 液体玻璃知识库与 C1 数据绑定
 */
import { createKbModal, resolveTopWindow, ensureStylesheetInDoc } from './lib/kb-modal.mjs';
import { createTreasureHeavenModal } from './lib/treasure-heaven.mjs?rev=7.1.1-mv';
import { mutateMvuStatData } from './lib/mvu-bridge.mjs';
import { resolveFangYuanStagePortrait, resolveCharacterPortrait, FANGYUAN_STAGES, FANGYUAN_CLONES } from './lib/portraits.mjs';

const VERSION = '7.1.0';
const BHT_EARLY_KEY = 'gzr-v7:bht-early-unlock';
const HALO_STYLES = [
  ['大贤者', '史莱姆大贤者风：无机质冷静，「告。……解：……」直给最优解与情报盲区'],
  ['原著智道推演', '《蛊真人》智道推演：念头如电、冷峻克制，直指蛊道生克与利益破绽'],
  ['毒舌军师', '辛辣毒舌幕后军师：毫不留情拆穿蠢招，给出极端务实狠辣的破局法'],
  ['自定义风格', '由你自定义说话口吻、开场词与推演结构'],
];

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
  return /^00[_·\s]|沙盒自定义纪元/.test(String(st.当前阶段 || '')) || /出生前|降世前|太古|远古|上古|中古|近古|三王时代/.test(String(st.纪年 || ''));
}
function readHaloState(sd) {
  const h = (sd && sd.系统 && sd.系统.智慧光晕) || {};
  return {
    enabled: h.启用 === true || h.启用 === 'true' || h.启用 === '开启',
    style: (typeof h.风格 === 'string' && h.风格.trim()) || '大贤者',
    custom: (typeof h.自定义风格 === 'string' && h.自定义风格.trim()) || '',
  };
}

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
      { id: 'chars', label: '原著角色志（横向叙事）', sub: '597 位 · 无图留冷白空白底' },
      { id: 'immortal', label: '仙蛊图鉴', sub: '242 只六至九转仙蛊' },
      { id: 'mortal', label: '凡蛊图鉴', sub: '490 只一至五转凡蛊' },
      { id: 'kills', label: '杀招配方库', sub: '503 套凡/仙/战场杀招' },
    ],
  },
  {
    title: '世界观与规则速查', big: false,
    items: [
      { id: 'world', label: '福地洞天、地灵与跨转质变', sub: '87 篇设定' },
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

  // ── 顶层高清立绘大图灯箱（支持大命簿与楼内状态栏点击人物/分身立绘查看大图） ──
  const lightbox = el('dialog', 'gz-img-lightbox');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', '角色立绘大图');
  const lbBox = el('div', 'gz-img-lb-box');
  const lbHead = el('div', 'gz-img-lb-head');
  const lbTitle = el('strong', '', '');
  const lbClose = el('button', 'gz-btn is-black', '关闭'); lbClose.type = 'button'; lbClose.style.minHeight = '28px';
  lbHead.appendChild(lbTitle); lbHead.appendChild(lbClose);
  const lbImg = el('img', 'gz-img-lb-img');
  const lbNote = el('div', 'gz-sub gz-img-lb-note', '');
  lbBox.appendChild(lbHead); lbBox.appendChild(lbImg); lbBox.appendChild(lbNote);
  lightbox.appendChild(lbBox);
  root.appendChild(lightbox);

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    try { if (lightbox.open && typeof lightbox.close === 'function') lightbox.close(); } catch (_) {}
  }
  function openPortraitLightbox(src, title = '', note = '') {
    if (!src) return;
    lbImg.src = src;
    lbImg.alt = title || '角色立绘';
    lbTitle.textContent = title || '角色立绘';
    lbNote.textContent = note || '';
    lbNote.hidden = !note;
    try { if (!lightbox.open && typeof lightbox.showModal === 'function') lightbox.showModal(); } catch (_) {}
    lightbox.classList.add('is-open');
  }
  lbClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
  lightbox.addEventListener('cancel', (e) => { e.preventDefault(); closeLightbox(); });

  const avFileInput = el('input');
  avFileInput.type = 'file';
  avFileInput.accept = 'image/png,image/jpeg,image/webp';
  avFileInput.hidden = true;
  root.appendChild(avFileInput);

  const kb = createKbModal({ baseUrl, mountRoot: root, useTopWindow: false });
  const treasure = createTreasureHeavenModal({
    baseUrl,
    mountRoot: root,
    useTopWindow: false,
    onStateChanged(nextSd) {
      if (nextSd && typeof nextSd === 'object') {
        state.data = nextSd;
        renderAll();
      }
    },
  });

  function isBhtEarlyUnlocked() {
    try { return topWin.localStorage.getItem(BHT_EARLY_KEY) === '1'; } catch (_) { return false; }
  }
  function setBhtEarlyUnlocked(val) {
    try { topWin.localStorage.setItem(BHT_EARLY_KEY, val ? '1' : '0'); } catch (_) {}
    try { topWin.dispatchEvent(new topWin.CustomEvent('gz-v7-state-updated', { detail: state.data })); } catch (_) {}
  }
  function canOpenTreasure(sd) {
    return isImmortalState(sd) || isBhtEarlyUnlocked();
  }

  let state = {
    data: null,
    messageId: null,
    isLatest: true,
    adapter: options.adapter || null,
    activeTab: 'overview',
    dockPinned: false,
    railOpen: false,
    railKey: 'aperture',
    fyStageOverride: '',
    fyStageDrawerOpen: false,
    cloneAddOpen: false,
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
    if (custom) return { mask: custom, center: custom, isCustom: true, source: '本地自定义头像', stageLabel: '自定义头像' };
    const isFY = String((sd && sd.线路) || '').includes('方源');
    if (isFY) {
      if (state.fyStageOverride) {
        const allFy = [...FANGYUAN_STAGES, ...FANGYUAN_CLONES];
        const hit = allFy.find((x) => x.id === state.fyStageOverride);
        if (hit) {
          const url = baseUrl + 'assets/portraits/' + hit.file;
          return { mask: url, center: url, isCustom: true, source: '方源立绘手动切换', stageLabel: hit.label };
        }
      }
      const autoFy = resolveFangYuanStagePortrait(baseUrl, sd);
      return { mask: autoFy.src, center: autoFy.src, isCustom: true, source: '方源阶段自动联动', stageLabel: autoFy.label };
    }
    const persona = detectStPersonaAvatar(doc);
    if (persona) return { mask: persona, center: persona, isCustom: true, source: '酒馆 Persona 头像', stageLabel: 'Persona' };
    return {
      mask: baseUrl + 'assets/fangyuan_avatar_full.jpg',
      center: baseUrl + 'assets/fangyuan_center.png',
      isCustom: false,
      source: '默认立绘',
      stageLabel: '默认',
    };
  }

  function makePortraitFrame(portrait, displayName, extraNote = '', sizeCls = '') {
    const box = el('div', 'gz-rel-avatar' + (sizeCls ? ' ' + sizeCls : '') + (portrait ? ' has-img' : ' is-blank'));
    if (portrait && portrait.src) {
      const img = el('img');
      img.src = portrait.src;
      img.alt = displayName + '立绘';
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        img.remove();
        box.classList.remove('has-img');
        box.classList.add('is-blank');
      }, { once: true });
      box.appendChild(img);
      box.title = `点击查看「${portrait.label || displayName}」高清立绘`;
      box.setAttribute('role', 'button');
      box.tabIndex = 0;
      const openFn = () => openPortraitLightbox(portrait.src, portrait.label || displayName, extraNote);
      box.addEventListener('click', openFn);
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFn(); } });
    }
    return box;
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
    ['aperture', '福地空窍'],
    ['clones', '分身状态'],
    ['rel', '因缘心声'],
    ['events', '行迹任务'],
    ['control', '控制中心'],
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

  const bhtNavBtn = el('button', 'gz-btn is-gold', '宝黄天');
  bhtNavBtn.type = 'button'; bhtNavBtn.style.minHeight = '30px';
  bhtNavBtn.addEventListener('click', () => {
    setMega(false);
    treasure.open(state.data, 'market');
  });

  const closeBtn = el('button', 'gz-btn is-black', '收起命簿');
  closeBtn.type = 'button'; closeBtn.style.minHeight = '30px';
  closeBtn.addEventListener('click', close);

  navRight.appendChild(bhtNavBtn);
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
  const SHORT_LABELS = { overview: '中枢', aperture: '空窍', clones: '分身', rel: '心声', events: '纪事', control: '控制' };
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
    const infoR = el('div'); infoR.style.display = 'flex'; infoR.style.alignItems = 'center'; infoR.style.gap = '8px'; infoR.style.flexWrap = 'wrap';
    if (String(sd.线路 || '').includes('方源')) {
      const fyBtn = el('button', 'gz-btn', `立绘：${av.stageLabel} ▾`);
      fyBtn.type = 'button'; fyBtn.style.minHeight = '28px'; fyBtn.style.padding = '2px 10px';
      fyBtn.addEventListener('click', () => {
        state.fyStageDrawerOpen = !state.fyStageDrawerOpen;
        renderOverview(state.data || {});
      });
      infoR.appendChild(fyBtn);
    }
    infoR.appendChild(el('span', 'gz-mask-pill', '下滑收起顶栏，底部浮现扁圆导航 ⇣'));
    info.appendChild(infoL);
    info.appendChild(infoR);
    frame.appendChild(mImg); frame.appendChild(grad); frame.appendChild(info);
    spacer.appendChild(frame);
    v.appendChild(spacer);
    maskRefs = { frame, img: mImg, info };

    // 2. 主体银白工作台
    const body = el('div', 'gz-panel-body');

    // 方源线：可展开的「分阶段 / 分身立绘速切抽屉」
    if (String(sd.线路 || '').includes('方源') && state.fyStageDrawerOpen) {
      const fyDrawer = el('section', 'gz-glass-card gz-fy-stage-drawer');
      const dTop = el('div'); dTop.style.display = 'flex'; dTop.style.justifyContent = 'space-between'; dTop.style.alignItems = 'center'; dTop.style.gap = '8px'; dTop.style.flexWrap = 'wrap';
      dTop.appendChild(el('strong', '', '方源立绘切换（本体八大时期 + 七大分身）'));
      const autoReset = el('button', 'gz-btn', '跟随剧情阶段自动联动'); autoReset.type = 'button'; autoReset.style.minHeight = '26px';
      autoReset.addEventListener('click', () => {
        state.fyStageOverride = '';
        renderAll();
        toast('方源立绘已恢复跟随剧情阶段自动切换');
      });
      dTop.appendChild(autoReset);
      fyDrawer.appendChild(dTop);

      [['本体八大时期', FANGYUAN_STAGES], ['七大分身与伪装', FANGYUAN_CLONES]].forEach(([gLbl, arr]) => {
        const row = el('div', 'gz-char-gallery-row');
        row.appendChild(el('span', 'gz-char-gallery-lbl', gLbl));
        const strip = el('div', 'gz-char-gallery-pills');
        arr.forEach((item) => {
          const isCur = state.fyStageOverride === item.id || (!state.fyStageOverride && av.stageLabel === item.label);
          const pb = el('button', 'gz-gu-check-pill' + (isCur ? ' is-picked' : ''), item.label);
          pb.type = 'button';
          pb.addEventListener('click', () => {
            state.fyStageOverride = item.id;
            renderAll();
            toast(`已切换方源立绘：${item.label}`);
          });
          strip.appendChild(pb);
        });
        row.appendChild(strip);
        fyDrawer.appendChild(row);
      });
      body.appendChild(fyDrawer);
    }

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

    // 若为蛊仙/拥有福地洞天，在中枢直接展示「福地/洞天状态」专卡 + 宝黄天快捷入口
    const ap = sd.窍藏 || {};
    if (isImmortalState(sd)) {
      const blSec = el('section', 'gz-glass-card gz-reveal gz-pitem'); blSec.style.setProperty('--pi', '4');
      const blTop = el('div'); blTop.style.display = 'flex'; blTop.style.justifyContent = 'space-between'; blTop.style.alignItems = 'center'; blTop.style.flexWrap = 'wrap'; blTop.style.gap = '8px';
      const blTitle = el('div'); blTitle.style.display = 'flex'; blTitle.style.alignItems = 'center'; blTitle.style.gap = '8px';
      blTitle.appendChild(el('strong', '', `福地 / 洞天状态 · ${fmt(ap.名称, fmt(ap.类型, '仙窍'))}`));
      if (present(ap.品阶)) blTitle.appendChild(el('span', 'gz-pill-tag', ap.品阶));
      const blActs = el('div'); blActs.style.display = 'flex'; blActs.style.gap = '6px';
      const blDet = el('button', 'gz-btn', '详情与产出'); blDet.type = 'button'; blDet.style.minHeight = '28px';
      blDet.addEventListener('click', () => switchTab('aperture', false));
      const blBht = el('button', 'gz-btn is-gold', '进宝黄天 ↗'); blBht.type = 'button'; blBht.style.minHeight = '28px';
      blBht.addEventListener('click', () => treasure.open(state.data, 'market'));
      blActs.appendChild(blDet); blActs.appendChild(blBht);
      blTop.appendChild(blTitle); blTop.appendChild(blActs);
      blSec.appendChild(blTop);

      const blGrid = el('div', 'gz-grid-4');
      const calWarn = /濒临|将至|不足|迫近|紧急|本月|数日/.test(String(ap.下次灾劫 || ''));
      [
        ['地灵 / 天灵', fmt(ap.地灵, '暂无')],
        ['光阴流速', fmt(ap.光阴流速, '待定')],
        ['下次灾劫', fmt(ap.下次灾劫, '平稳'), calWarn],
        ['天地二气', fmt(ap.天地二气, '充沛稳固')],
      ].forEach(([k, val, warn]) => {
        const p = el('div', 'gz-metric-pill');
        const vEl = el('strong', warn ? 'gz-val-red' : '', val); vEl.style.fontSize = '15px';
        p.appendChild(vEl); p.appendChild(el('span', 'gz-sub', k));
        blGrid.appendChild(p);
      });
      blSec.appendChild(blGrid);
      body.appendChild(blSec);
    }

    // 若已拥有分身，在中枢直接给出一行「现存分身速览」立绘条
    const cloneList = records(sd.分身);
    if (cloneList.length) {
      const clSec = el('section', 'gz-glass-card gz-reveal gz-pitem'); clSec.style.setProperty('--pi', '4');
      const clTop = el('div'); clTop.style.display = 'flex'; clTop.style.justifyContent = 'space-between'; clTop.style.alignItems = 'center'; clTop.style.flexWrap = 'wrap'; clTop.style.gap = '8px';
      clTop.appendChild(el('strong', '', `现存分身速览（共 ${cloneList.length} 具）`));
      const clGo = el('button', 'gz-btn', '进入分身状态栏 ›'); clGo.type = 'button'; clGo.style.minHeight = '28px';
      clGo.addEventListener('click', () => switchTab('clones', false));
      clTop.appendChild(clGo);
      clSec.appendChild(clTop);

      const clStrip = el('div', 'gz-clone-strip');
      cloneList.forEach((cl) => {
        const cv = cl.value && typeof cl.value === 'object' ? cl.value : {};
        const chip = el('button', 'gz-clone-mini');
        chip.type = 'button';
        const p = resolveCharacterPortrait(baseUrl, cl.key, { sd, extraText: cv.身份伪装 || cv.流派 || '' });
        const thumb = el('span', 'gz-clone-mini-thumb' + (p ? '' : ' is-blank'));
        if (p) {
          const im = el('img'); im.src = p.src; im.alt = cl.key;
          thumb.appendChild(im);
        }
        const meta = el('span', 'gz-clone-mini-meta');
        meta.appendChild(el('strong', '', cl.key));
        meta.appendChild(el('small', '', [cv.修为, cv.流派, cv.状态 || '活跃'].filter(present).join(' · ')));
        chip.appendChild(thumb);
        chip.appendChild(meta);
        chip.addEventListener('click', () => switchTab('clones', false));
        clStrip.appendChild(chip);
      });
      clSec.appendChild(clStrip);
      body.appendChild(clSec);
    }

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

  /* ─── 渲染分区 2：福地 / 空窍蛊藏（完整福地状态、蛊虫、杀招核验推演、道痕、仙蛊屋与产出） ─── */
  function renderAperture(sd) {
    const v = viewEls.aperture; v.replaceChildren();
    const body = el('div', 'gz-panel-body');
    const cult = sd.修为 || {}, ap = sd.窍藏 || {}, res = sd.资源 || {};
    const gus = records(sd.持有蛊虫), kms = records(sd.杀招), marks = records(ap.道痕);
    const houses = records(ap.仙蛊屋), prods = records(ap.福地产出), mats = records(res.材料);
    const imm = isImmortalState(sd);

    const headCard = el('section', 'gz-glass-card gz-pitem'); headCard.style.setProperty('--pi', '0');
    const top = el('div'); top.style.display = 'flex'; top.style.justifyContent = 'space-between'; top.style.flexWrap = 'wrap'; top.style.gap = '8px'; top.style.alignItems = 'center';
    top.appendChild(el('strong', '', imm ? `福地 / 洞天全景 · ${fmt(ap.名称, fmt(ap.类型, '仙窍'))}${present(ap.品阶) ? '（' + ap.品阶 + '）' : ''}` : `${ap.类型 || '空窍'}概况 · ${fmt(ap.概况, '凡人空窍')}`));
    top.appendChild(el('span', 'gz-pill-tag', `真元 ${fmt(cult.真元余量, '100%')} · 仙元 ${fmt(cult.仙元储备, '无')}`));
    headCard.appendChild(top);
    if (imm) {
      const bl4 = el('div', 'gz-grid-4');
      const calWarn = /濒临|将至|不足|迫近|紧急|本月|数日/.test(String(ap.下次灾劫 || ''));
      [
        ['地灵 / 天灵', fmt(ap.地灵, '暂无')],
        ['光阴流速', fmt(ap.光阴流速, '待定')],
        ['下次灾劫', fmt(ap.下次灾劫, '平稳'), calWarn],
        ['天地二气', fmt(ap.天地二气, '充沛稳固')],
      ].forEach(([k, val, warn]) => {
        const p = el('div', 'gz-metric-pill');
        p.appendChild(el('strong', warn ? 'gz-val-red' : '', val));
        p.appendChild(el('span', 'gz-sub', k));
        bl4.appendChild(p);
      });
      headCard.appendChild(bl4);
      if (present(ap.概况)) headCard.appendChild(el('div', 'gz-sub', '仙窍地貌与概况：' + ap.概况));
    }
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

    if (houses.length || prods.length || mats.length) {
      const prodSec = el('section', 'gz-glass-card gz-pitem'); prodSec.style.setProperty('--pi', '6');
      prodSec.appendChild(el('strong', '', '仙蛊屋 · 福地产出与仓中仙材'));
      const pg2 = el('div', 'gz-grid-2');
      if (houses.length) {
        const hc = el('div', 'gz-glass-card'); hc.style.padding = '12px 14px';
        hc.appendChild(el('strong', '', `仙蛊屋 (${houses.length})`));
        houses.forEach((h) => {
          const hv = h.value && typeof h.value === 'object' ? [h.value.转数, h.value.状态, h.value.能力].filter(present).join(' · ') : fmt(h.value, '');
          hc.appendChild(el('div', 'gz-sub', `${h.key}${hv ? '：' + hv : ''}`));
        });
        pg2.appendChild(hc);
      }
      if (prods.length) {
        const pc = el('div', 'gz-glass-card'); pc.style.padding = '12px 14px';
        pc.appendChild(el('strong', '', `福地资源产出 (${prods.length})`));
        prods.forEach((p) => {
          const pv = p.value && typeof p.value === 'object' ? [p.value.周期, p.value.状态, p.value.备注].filter(present).join(' · ') : fmt(p.value, '');
          pc.appendChild(el('div', 'gz-sub', `${p.key}${pv ? '：' + pv : ''}`));
        });
        pg2.appendChild(pc);
      }
      if (mats.length) {
        const mc = el('div', 'gz-glass-card'); mc.style.padding = '12px 14px';
        mc.appendChild(el('strong', '', `仓中仙材与食料 (${mats.length})`));
        mats.forEach((m) => mc.appendChild(el('div', 'gz-sub', `${m.key}：${fmt(m.value, '1')}`)));
        pg2.appendChild(mc);
      }
      prodSec.appendChild(pg2);
      body.appendChild(prodSec);
    }
    v.appendChild(body);
  }

  /* ─── 渲染分区 2.5：分身状态（蛊仙/方源多分身统筹 + 分身立绘 + 实时写入 MVU） ─── */
  function renderClones(sd) {
    const v = viewEls.clones; v.replaceChildren();
    const body = el('div', 'gz-panel-body');
    const clones = records(sd.分身);
    const imm = isImmortalState(sd);

    const headCard = el('section', 'gz-glass-card gz-pitem'); headCard.style.setProperty('--pi', '0');
    const hTop = el('div'); hTop.style.display = 'flex'; hTop.style.justifyContent = 'space-between'; hTop.style.alignItems = 'center'; hTop.style.flexWrap = 'wrap'; hTop.style.gap = '8px';
    const hL = el('div');
    hL.appendChild(el('strong', '', `分身状态统筹（共 ${clones.length} 具）`));
    hL.appendChild(el('div', 'gz-sub', imm ? '升仙后可通过分魂、纯梦求真体或分身秘法统筹各具分身；有对应立绘的分身自动显示立绘，自拟分身留冷白空白底。' : '当前为凡人期；升仙炼成分身后（或点右侧手动建档），各具分身的修为、仙窍、位置与任务均记录于此。'));
    const addToggle = el('button', state.cloneAddOpen ? 'gz-btn' : 'gz-btn is-red', state.cloneAddOpen ? '收起登记表' : '＋ 登记新分身');
    addToggle.type = 'button'; addToggle.style.minHeight = '30px';
    addToggle.addEventListener('click', () => { state.cloneAddOpen = !state.cloneAddOpen; renderClones(state.data || {}); });
    hTop.appendChild(hL); hTop.appendChild(addToggle);
    headCard.appendChild(hTop);

    if (state.cloneAddOpen) {
      const formBox = el('div', 'gz-cr-subsec');
      formBox.appendChild(el('span', 'gz-cr-label', '快捷套用原著方源分身模板（点击自动填充，可再修改）：'));
      const presetBar = el('div', 'gz-char-gallery-pills');
      const CLONE_PRESETS = [
        ['梦求真', '梦道', '七转', '纯梦求真体分身', '东海 · 梦境探索', '梦道仙窍', '梦甲仙蛊'],
        ['气海老祖', '气道', '八转', '东海气道第一散仙', '东海 / 天庭暗线', '气海洞天', '气道仙蛊'],
        ['吴帅', '奴道·龙人', '八转', '两天联盟盟主', '东海 · 龙宫', '龙人仙窍', '梦道/蚁道仙蛊'],
        ['何春秋', '宙道', '七转', '光阴长河宙道分身', '光阴支流', '宙道仙窍', '年道仙蛊'],
        ['战部渡', '变化道', '七转', '兽灾洞天英雄少年', '太古白天 · 兽灾洞天', '变化道仙窍', '变身仙蛊'],
        ['房睇长', '智道', '七转', '西漠房家客卿', '西漠 · 房家大本营', '智道仙窍', '豆神宫暗棋'],
      ];
      const fGrid = el('div', 'gz-cr-form-grid');
      const inName = el('input', 'gz-cr-input-rect'); inName.placeholder = '分身名（如：梦求真 / 自拟名）';
      const inDao = el('input', 'gz-cr-input-rect'); inDao.placeholder = '流派（如：梦道 / 气道）';
      const inRank = el('input', 'gz-cr-input-rect'); inRank.placeholder = '修为（如：六转 / 七转 / 八转）';
      const inRole = el('input', 'gz-cr-input-rect'); inRole.placeholder = '身份伪装（如：纯梦求真体分身）';
      const inLoc = el('input', 'gz-cr-input-rect'); inLoc.placeholder = '当前位置（如：东海）';
      const inAp = el('input', 'gz-cr-input-rect'); inAp.placeholder = '所属仙窍（选填）';
      const inGu = el('input', 'gz-cr-input-rect'); inGu.placeholder = '核心蛊虫（选填）';
      const inTask = el('input', 'gz-cr-input-rect'); inTask.placeholder = '当前任务/布局（选填）';

      CLONE_PRESETS.forEach(([nm, dao, rk, rl, lc, ap, gu]) => {
        const b = el('button', 'gz-gu-check-pill', `＋ ${nm}`); b.type = 'button';
        b.addEventListener('click', () => {
          inName.value = nm; inDao.value = dao; inRank.value = rk; inRole.value = rl;
          inLoc.value = lc; inAp.value = ap; inGu.value = gu;
        });
        presetBar.appendChild(b);
      });
      formBox.appendChild(presetBar);
      [inName, inDao, inRank, inRole, inLoc, inAp, inGu, inTask].forEach((inp) => fGrid.appendChild(inp));
      formBox.appendChild(fGrid);

      const saveBtn = el('button', 'gz-btn is-black', '写入当前存档 /分身');
      saveBtn.type = 'button'; saveBtn.style.justifySelf = 'start';
      saveBtn.addEventListener('click', async () => {
        const nm = String(inName.value || '').trim();
        if (!nm) { toast('请先输入分身名称', true); return; }
        const res = await mutateMvuStatData(topWin, (s) => {
          if (!s.分身 || typeof s.分身 !== 'object') s.分身 = {};
          s.分身[nm] = {
            流派: String(inDao.value || '').trim() || '综合',
            修为: String(inRank.value || '').trim() || '六转',
            身份伪装: String(inRole.value || '').trim() || '分魂化身',
            位置: String(inLoc.value || '').trim() || '仙窍待命',
            仙窍: String(inAp.value || '').trim() || '独立仙窍',
            核心蛊: String(inGu.value || '').trim() || '按本体调拨',
            状态: '活跃',
            任务: String(inTask.value || '').trim() || '待命',
          };
        }, { messageId: state.messageId, fallbackData: state.data });
        if (res.statData) state.data = res.statData;
        state.cloneAddOpen = false;
        toast(res.ok ? `已登记分身「${nm}」并同步存档` : `已登记分身「${nm}」（本地预览）`);
        renderAll();
      });
      formBox.appendChild(saveBtn);
      headCard.appendChild(formBox);
    }
    body.appendChild(headCard);

    if (clones.length) {
      const cGrid = el('div', 'gz-grid-2');
      clones.forEach((cl, idx) => {
        const cv = cl.value && typeof cl.value === 'object' ? cl.value : {};
        const stTxt = cv.状态 || '活跃';
        const card = el('article', 'gz-glass-card gz-pitem'); card.style.setProperty('--pi', String(Math.min(6, idx + 1)));

        const rowLayout = el('div', 'gz-rel-card-layout');
        const portrait = resolveCharacterPortrait(baseUrl, cl.key, { sd, extraText: [cv.身份伪装, cv.流派, cv.备注].filter(present).join(' ') });
        rowLayout.appendChild(makePortraitFrame(portrait, cl.key, [cv.修为, cv.流派, cv.身份伪装].filter(present).join(' · ')));

        const info = el('div', 'gz-rel-card-main');
        const top = el('div'); top.style.display = 'flex'; top.style.justifyContent = 'space-between'; top.style.alignItems = 'center'; top.style.gap = '6px'; top.style.flexWrap = 'wrap';
        top.appendChild(el('strong', '', `${cl.key}${cv.修为 ? ' · ' + cv.修为 : ''}`));
        top.appendChild(el('span', 'gz-pill-tag ' + bugStatusTone(stTxt), stTxt));
        info.appendChild(top);
        info.appendChild(el('div', 'gz-sub', [cv.流派, cv.身份伪装].filter(present).join(' · ') || '分身化身'));
        if (present(cv.位置) || present(cv.仙窍)) {
          info.appendChild(el('div', 'gz-sub', `位置：${fmt(cv.位置, '—')}${present(cv.仙窍) ? ' ｜ 仙窍：' + cv.仙窍 : ''}`));
        }
        if (present(cv.核心蛊)) info.appendChild(el('div', 'gz-sub', '核心蛊：' + cv.核心蛊));
        if (present(cv.任务)) info.appendChild(el('div', 'gz-voice-box', '当前任务：' + cv.任务));
        if (present(cv.备注)) info.appendChild(el('div', 'gz-sub', '备注：' + cv.备注));

        const acts = el('div'); acts.style.display = 'flex'; acts.style.gap = '6px'; acts.style.flexWrap = 'wrap'; acts.style.marginTop = '4px';
        const actBtn = el('button', 'gz-btn is-red', '切此分身行动');
        actBtn.type = 'button'; actBtn.style.minHeight = '26px'; actBtn.style.padding = '2px 10px'; actBtn.style.fontSize = '11.5px';
        actBtn.addEventListener('click', () => {
          appendToHostInput(doc, `【切换分身视角·${cl.key}】我分出一缕心神主掌分身「${cl.key}」（${[cv.修为, cv.流派, cv.位置].filter(present).join('·')}），继续推进当前布局：`, toast);
          close();
        });
        const delBtn = el('button', 'gz-btn', '移除');
        delBtn.type = 'button'; delBtn.style.minHeight = '26px'; delBtn.style.padding = '2px 8px'; delBtn.style.fontSize = '11.5px';
        delBtn.addEventListener('click', async () => {
          const res = await mutateMvuStatData(topWin, (s) => {
            if (s.分身 && typeof s.分身 === 'object') delete s.分身[cl.key];
          }, { messageId: state.messageId, fallbackData: state.data });
          if (res.statData) state.data = res.statData;
          toast(`已移出分身「${cl.key}」`);
          renderAll();
        });
        acts.appendChild(actBtn);
        acts.appendChild(delBtn);
        info.appendChild(acts);

        rowLayout.appendChild(info);
        card.appendChild(rowLayout);
        cGrid.appendChild(card);
      });
      body.appendChild(cGrid);
    } else {
      const emp = el('section', 'gz-glass-card gz-pitem'); emp.style.setProperty('--pi', '1');
      emp.appendChild(el('strong', '', '当前尚未登记分身'));
      emp.appendChild(el('div', 'gz-sub', '当你升仙后炼成分身（如纯梦求真体、气道/宙道/奴道分身等），AI 会自动在每回合同步写入此处；你也可以点上方「＋ 登记新分身」随时手动添加。'));
      body.appendChild(emp);
    }
    v.appendChild(body);
  }

  /* ─── 渲染分区 3：因缘与心声（全角色立绘/无图空白占位 + C1 关系分栏 + 必显心声 + C1 空窍迷雾） ─── */
  function renderRel(sd) {
    const v = viewEls.rel; v.replaceChildren();
    const body = el('div', 'gz-panel-body');
    const rels = records(sd.关键关系);
    const isFY = String(sd.线路 || '').includes('方源');

    if (rels.length) {
      rels.forEach((r, idx) => {
        const val = r.value && typeof r.value === 'object' ? r.value : {};
        const card = el('section', 'gz-glass-card gz-pitem'); card.style.setProperty('--pi', String(Math.min(6, idx)));

        const topLayout = el('div', 'gz-rel-card-layout');
        const portrait = resolveCharacterPortrait(baseUrl, r.key, {
          sd,
          extraText: [val.外貌特征, val.备注, val.关系, val.修为].filter(present).join(' '),
        });
        topLayout.appendChild(makePortraitFrame(portrait, r.key, [val.修为, val.立场, val.外貌特征].filter(present).join(' · ')));

        const mainCol = el('div', 'gz-rel-card-main');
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
        mainCol.appendChild(head);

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
        mainCol.appendChild(g2);

        topLayout.appendChild(mainCol);
        card.appendChild(topLayout);
        body.appendChild(card);
      });
    } else {
      body.appendChild(el('div', 'gz-glass-card gz-sub', '暂无登记关键关系。'));
    }

    // 线路专属状态块：若为方源出生前沙盒纪元，静默方源动态；否则按原创/方源线显示
    if (!isFY && isPreFyEra(sd)) {
      const fCard = el('section', 'gz-glass-card gz-pitem'); fCard.style.setProperty('--pi', '6');
      fCard.appendChild(el('strong', '', `独立沙盒纪元 · ${fmt(sd.剧情阶段 && sd.剧情阶段.纪年, '方源出生前')}`));
      fCard.appendChild(el('div', 'gz-sub', '当前处于方源出生前的自定义年代，原著方源尚未降世，十八阶段主线与方源追踪已自动静默。'));
      body.appendChild(fCard);
    } else if (!isFY && sd.方源动态) {
      const fy = sd.方源动态;
      const fCard = el('section', 'gz-glass-card gz-pitem'); fCard.style.setProperty('--pi', '6');
      const fyLayout = el('div', 'gz-rel-card-layout');
      const fyPort = resolveFangYuanStagePortrait(baseUrl, sd, fy.伪装身份 || '');
      fyLayout.appendChild(makePortraitFrame(fyPort, '古月方源', `${fy.伪装身份 || '古月方源'} · ${fy.修为 || ''}`));
      const fyMain = el('div', 'gz-rel-card-main');
      fyMain.appendChild(el('strong', '', '暗线 NPC · 方源动态（与玩家严格分轨）'));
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
      fyMain.appendChild(g4);
      if (present(fy.阶段目标状态)) {
        fyMain.appendChild(el('div', 'gz-voice-box', '阶段目标销账：' + fy.阶段目标状态));
      }
      fyLayout.appendChild(fyMain);
      fCard.appendChild(fyLayout);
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
      mCard.appendChild(el('strong', '', `当前存档兼容状态（变量 ${ver} → 界面 V${VERSION}）`));
      mCard.appendChild(el('div', 'gz-sub', 'V7.1 面板已自动兼容旧档缺省字段，不会报错丢失数据。若在最新楼层游玩，福地状态与智慧光晕控制均可直接生效。'));
      body.appendChild(mCard);
    }
    v.appendChild(body);
  }

  /* ─── 渲染分区 5：控制中心（无限智慧光晕 + 宝黄天小手机 + 显示偏好） ─── */
  function renderControl(sd) {
    const v = viewEls.control; v.replaceChildren();
    const body = el('div', 'gz-panel-body');
    const halo = readHaloState(sd);
    const imm = isImmortalState(sd);
    const earlyBht = isBhtEarlyUnlocked();

    // 1. 无限智慧光晕控制中心
    const haloCard = el('section', 'gz-glass-card gz-pitem'); haloCard.style.setProperty('--pi', '0');
    const hHead = el('div'); hHead.style.display = 'flex'; hHead.style.justifyContent = 'space-between'; hHead.style.alignItems = 'center'; hHead.style.flexWrap = 'wrap'; hHead.style.gap = '10px';
    const hTitle = el('div');
    hTitle.appendChild(el('strong', '', '无限智慧光晕 · 推演中枢'));
    hTitle.appendChild(el('div', 'gz-sub', '正文主动发问时才弹出推演卡，按当前已知情报给最优解；关闭时 0 Token。'));
    const hStatusPill = el('span', 'gz-pill-tag' + (halo.enabled ? ' is-red' : ' is-dormant'), halo.enabled ? `已启用 · ${halo.style}` : '已关闭（0 Token）');
    hHead.appendChild(hTitle);
    hHead.appendChild(hStatusPill);
    haloCard.appendChild(hHead);

    let draftEnabled = halo.enabled;
    let draftStyle = halo.style;
    let draftCustom = halo.custom;

    const swRow = el('div'); swRow.style.display = 'flex'; swRow.style.alignItems = 'center'; swRow.style.gap = '10px'; swRow.style.flexWrap = 'wrap';
    const toggleBtn = el('button', draftEnabled ? 'gz-btn is-red' : 'gz-btn is-black', draftEnabled ? '● 已开启无限智慧光晕（点击关闭）' : '○ 当前关闭（点击开启）');
    toggleBtn.type = 'button';

    const styleGrid = el('div', 'gz-ctrl-style-grid');
    const customBox = el('div', 'gz-cr-subsec');
    customBox.appendChild(el('span', 'gz-cr-label', '自定义说话风格与口吻'));
    const customIn = el('textarea', 'gz-cr-textarea');
    customIn.value = draftCustom;
    customIn.placeholder = '例如：像冷静沉稳的古宗长老，每次先用一句话定性局势，再列上中下三策并提醒未知死角。';
    customIn.addEventListener('input', () => { draftCustom = customIn.value; });
    customBox.appendChild(customIn);

    const saveMsg = el('div', 'gz-sub', '');
    async function persistHalo(nextEnabled, nextStyle, nextCustom) {
      draftEnabled = nextEnabled;
      draftStyle = nextStyle;
      draftCustom = nextCustom;
      const res = await mutateMvuStatData(topWin, (s) => {
        if (!s.系统 || typeof s.系统 !== 'object') s.系统 = {};
        s.系统.智慧光晕 = {
          启用: Boolean(nextEnabled),
          风格: nextStyle || '大贤者',
          自定义风格: String(nextCustom || '').trim(),
        };
      }, { messageId: state.messageId, fallbackData: state.data });
      if (res.statData) state.data = res.statData;
      if (res.ok) {
        saveMsg.textContent = `已实时同步至当前存档（${res.mode}），下一回合正文提问即按「${nextEnabled ? nextStyle : '关闭'}」生效！`;
        toast(nextEnabled ? `无限智慧光晕已开启（风格：${nextStyle}）` : '无限智慧光晕已关闭（0 Token）');
      } else {
        saveMsg.textContent = res.error || '当前处于只读预览，开局后将在酒馆存档生效。';
        toast('已更新本界面预览（实时写入需在酒馆激活 MVU 后生效）');
      }
      renderAll();
    }

    toggleBtn.addEventListener('click', () => persistHalo(!draftEnabled, draftStyle, draftCustom));
    swRow.appendChild(toggleBtn);
    haloCard.appendChild(swRow);

    HALO_STYLES.forEach(([stName, stDesc]) => {
      const cardBtn = el('button', 'gz-ctrl-style-card' + (draftStyle === stName ? ' is-selected' : ''));
      cardBtn.type = 'button';
      cardBtn.appendChild(el('strong', '', stName));
      cardBtn.appendChild(el('span', 'gz-sub', stDesc));
      cardBtn.addEventListener('click', () => {
        draftStyle = stName;
        customBox.hidden = draftStyle !== '自定义风格';
        if (stName !== '自定义风格') persistHalo(draftEnabled, stName, draftCustom);
        else {
          Array.from(styleGrid.children).forEach((c, idx) => c.classList.toggle('is-selected', HALO_STYLES[idx][0] === stName));
        }
      });
      styleGrid.appendChild(cardBtn);
    });
    haloCard.appendChild(styleGrid);
    customBox.hidden = draftStyle !== '自定义风格';
    const saveCustomBtn = el('button', 'gz-btn is-red', '保存自定义风格并同步存档');
    saveCustomBtn.type = 'button';
    saveCustomBtn.addEventListener('click', () => persistHalo(true, '自定义风格', customIn.value));
    customBox.appendChild(saveCustomBtn);
    haloCard.appendChild(customBox);

    // 示例效果卡片预览
    const previewCard = el('div', 'gz-halo-preview');
    previewCard.appendChild(el('div', 'gz-halo-preview-head', `正文效果预览 · ${draftStyle} · 无限智慧光晕`));
    const sampleTxt = draftStyle === '大贤者'
      ? '告。依据当前已知情报：敌方仅展露三转火道手段，剩余底牌未知。\n解：优先借地形拉距消耗其真元，留一枚防御蛊应对暗手。\n注：未知盲区——对方背后是否另有同伙埋伏，建议先以侦察蛊试探三百步内动静。'
      : (draftStyle === '毒舌军师'
        ? '别硬冲送人头了。你手里连对方几只底牌蛊都没摸清，上去对拼纯属赌命。先丢侦察蛊探清四周暗哨，逼他先亮防御手段再动杀招。'
        : (draftStyle === '原著智道推演'
          ? '念头闪动，局势已明：敌明我暗，但敌方底牌尚属未知。宜先示弱诱其先手，以侦察手段补全空窍情报后再定进退。'
          : (draftCustom || '（将严格按你的自定义口吻，基于当前已知信息给出最优解与盲区提示）')));
    previewCard.appendChild(el('div', 'gz-sub', sampleTxt));
    haloCard.appendChild(previewCard);
    if (saveMsg.textContent) haloCard.appendChild(saveMsg);
    body.appendChild(haloCard);

    // 2. 宝黄天 · 换皮小手机控制
    const bhtCard = el('section', 'gz-glass-card gz-pitem'); bhtCard.style.setProperty('--pi', '1');
    const bTop = el('div'); bTop.style.display = 'flex'; bTop.style.justifyContent = 'space-between'; bTop.style.alignItems = 'center'; bTop.style.flexWrap = 'wrap'; bTop.style.gap = '8px';
    bTop.appendChild(el('strong', '', '宝黄天 · 神念小手机'));
    bTop.appendChild(el('span', 'gz-pill-tag', imm ? '已成蛊仙 · 自动解锁' : (earlyBht ? '沙盒提前解锁中' : '凡人期暂未解锁')));
    bhtCard.appendChild(bTop);
    bhtCard.appendChild(el('div', 'gz-sub', '成为六转蛊仙后自动开放宝黄天小手机：支持独立配置 OpenAI 兼容 API 实时神念砍价、自动匹配空窍蛊虫喂养食料、天灵直接交割写回 MVU 并一键把交割纪要发回主聊天。'));
    const bActs = el('div'); bActs.style.display = 'flex'; bActs.style.gap = '8px'; bActs.style.flexWrap = 'wrap';
    const openBhtBtn = el('button', 'gz-btn is-gold', '打开宝黄天小手机 ›');
    openBhtBtn.type = 'button';
    openBhtBtn.disabled = !canOpenTreasure(sd);
    openBhtBtn.addEventListener('click', () => treasure.open(state.data, 'market'));
    const cfgBhtBtn = el('button', 'gz-btn', '配置宝黄天独立 API');
    cfgBhtBtn.type = 'button';
    cfgBhtBtn.addEventListener('click', () => treasure.open(state.data, 'config'));
    const earlyBtn = el('button', 'gz-btn', earlyBht ? '关闭凡人提前解锁' : '沙盒模式：提前解锁宝黄天');
    earlyBtn.type = 'button';
    earlyBtn.hidden = imm;
    earlyBtn.addEventListener('click', () => {
      setBhtEarlyUnlocked(!earlyBht);
      renderAll();
      toast(!earlyBht ? '已开启宝黄天提前解锁，状态栏与顶栏入口已亮起' : '已关闭凡人提前解锁');
    });
    bActs.appendChild(openBhtBtn);
    bActs.appendChild(cfgBhtBtn);
    bActs.appendChild(earlyBtn);
    bhtCard.appendChild(bActs);
    body.appendChild(bhtCard);

    // 3. 状态栏与动效偏好
    const prefCard = el('section', 'gz-glass-card gz-pitem'); prefCard.style.setProperty('--pi', '2');
    prefCard.appendChild(el('strong', '', '界面与动效偏好'));
    const pActs = el('div'); pActs.style.display = 'flex'; pActs.style.gap = '8px'; pActs.style.flexWrap = 'wrap';
    const bInline = el('button', 'gz-btn', '切为楼内展开状态栏'); bInline.type = 'button';
    bInline.addEventListener('click', () => {
      try { topWin.localStorage.setItem('gzr-v6:hud-mode', 'inline'); } catch (_) {}
      try { topWin.dispatchEvent(new topWin.CustomEvent('gz-v6-hud-mode', { detail: 'inline' })); } catch (_) {}
      toast('已切换为跟在聊天后面的楼内状态栏');
    });
    const bOverlay = el('button', 'gz-btn', '切为极简轻壳 + 大命簿'); bOverlay.type = 'button';
    bOverlay.addEventListener('click', () => {
      try { topWin.localStorage.setItem('gzr-v6:hud-mode', 'overlay'); } catch (_) {}
      try { topWin.dispatchEvent(new topWin.CustomEvent('gz-v6-hud-mode', { detail: 'overlay' })); } catch (_) {}
      toast('已切换为极简单行轻壳 + 全屏大命簿');
    });
    const reducedNow = root.getAttribute('data-gz-reduced') === 'true';
    const bRed = el('button', 'gz-btn', reducedNow ? '动效：已减弱（点此恢复）' : '减弱切页与过渡动效'); bRed.type = 'button';
    bRed.addEventListener('click', () => {
      const next = root.getAttribute('data-gz-reduced') !== 'true';
      root.setAttribute('data-gz-reduced', String(next));
      renderControl(state.data || {});
      toast(next ? '已减弱面板过渡动效' : '已恢复完整物理切页动效');
    });
    pActs.appendChild(bInline); pActs.appendChild(bOverlay); pActs.appendChild(bRed);
    prefCard.appendChild(pActs);
    body.appendChild(prefCard);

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
    bhtNavBtn.hidden = !canOpenTreasure(sd);
    renderOverview(sd);
    renderAperture(sd);
    renderClones(sd);
    renderRel(sd);
    renderEvents(sd);
    renderControl(sd);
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
      if (lightbox.classList.contains('is-open')) { closeLightbox(); return; }
      setMega(false);
      kb.close();
      treasure.close();
      close();
    }
  }
  doc.addEventListener('keydown', onKeydown);

  function open(tab = 'overview', payload = null) {
    fetchLiveData(payload);
    if (tab === 'portrait') {
      if (payload && payload.src) openPortraitLightbox(payload.src, payload.title || '', payload.note || '');
      return;
    }
    if (tab === 'kb') {
      kb.open((payload && payload.cat) || 'chars', (payload && payload.triggerEl) || null, (payload && payload.charId) || null, payload && payload.onPickItem);
      return;
    }
    if (tab === 'treasure') {
      if (!canOpenTreasure(state.data || {})) {
        toast('尚未成为六转蛊仙，可在控制中心开启「沙盒提前解锁宝黄天」或配置独立 API');
        open('control', payload);
        return;
      }
      treasure.open(state.data, (payload && payload.bhtTab) || 'market');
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
    closeLightbox();
    kb.destroy();
    treasure.destroy();
    root.remove();
    if (topWin.__GZ_V6_PANEL__ === api) delete topWin.__GZ_V6_PANEL__;
  }

  const api = {
    version: VERSION,
    open,
    close,
    openKb: kb.open,
    openTreasure(initialTab = 'market', data = null) {
      if (data) state.data = data;
      treasure.open(state.data, initialTab);
    },
    refresh(p) {
      fetchLiveData(p);
      renderAll();
      treasure.refresh(state.data);
    },
    destroy,
  };
  topWin.__GZ_V6_PANEL__ = api;
  return api;
}
