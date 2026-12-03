/**
 * 《蛊真人 V6.0》卷首导航页模块 (nav.mjs)
 * - 极细无衬线体 + 实拍 8K 降采样 Pearl Glass → Obsidian Glass 零锯齿推入纯黑长卷
 * - Apple 紧凑吸顶 + 黑底自动反色 + Apple 全宽零跳动大菜单
 * - iOS 26 液体玻璃知识库（动态读取静态分片）+ Firewatch 五层山海视差对比切换
 * - 严格遵守 DESIGN.md：.gz-v6-root 隔离、零未消毒 innerHTML、无障碍、降级容错
 */
import { createKbModal } from './lib/kb-modal.mjs';

const DEFAULT_COUNTS = { chars: 589, immortal: 231, mortal: 491, kills: 395, world: 83, fanon: 220 };

const SIX_VOLUMES = [
  { no: '卷一', name: '魔性不改', stages: '01—03 · 青茅山重生与覆灭', note: '一转至三转初阶。春秋蝉沉眠，月光蛊、酒虫与血颅破局，自青茅山杀出南疆。' },
  { no: '卷二', name: '魔头出山', stages: '04—06 · 商家城演武与三叉山', note: '三转中阶至四转巅峰。力道崛起、全力以赴与定仙游定鼎，白凝冰反水与狐仙福地。' },
  { no: '卷三', name: '魔行天下', stages: '07—09 · 北原王庭与升仙化僵', note: '五转至六转仙僵。借常山阴入王庭，八十八角真阳楼崩塌，化僵得力道仙蛊。' },
  { no: '卷四', name: '魔尊降世', stages: '10—12 · 仙僵经营与义天山', note: '六转仙僵至至尊仙胎。东海北原经营，百年炼道大会，义天山截胡幽魂成就至尊体。' },
  { no: '卷五', name: '魔临大世', stages: '13—15 · 至尊经营与宿命大战', note: '七转至八转。南疆武遗海、光阴长河夺红莲传承，天庭宿命大战彻底粉碎宿命蛊。' },
  { no: '卷六', name: '魔道永生', stages: '16—18 · 气海潜修、疯魔窟与幽天', note: '九转大爱仙尊。炼道成尊，疯魔窟三尊对弈，两界混战与幽天断章，问鼎永生。' },
];

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = String(text);
  return n;
}

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

function ensureStylesheet(baseUrl) {
  const id = 'gz-v6-tokens-css';
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = baseUrl + 'styles/v6-tokens.css';
  document.head.appendChild(link);
}

function defaultEnterCreator(toastFn) {
  try {
    const win = (window.parent && window.parent !== window) ? window.parent : window;
    const st = win.SillyTavern && win.SillyTavern.getContext ? win.SillyTavern.getContext() : null;
    if (st && st.swipe && typeof st.swipe.right === 'function') {
      st.swipe.right();
      return;
    }
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'GZ_V6_ENTER_CREATOR' }, '*');
    }
    const doc = win.document;
    const ta = doc && doc.getElementById('send_textarea');
    const btn = doc && doc.getElementById('send_but');
    const tag = '<start></start>';
    if (ta) {
      if (String(ta.value || '').trim()) {
        toastFn('酒馆输入框已有内容，未自动覆盖；请先处理或直接向右划卡进入创角。', true);
        ta.focus();
        return;
      }
      ta.value = tag;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
      if (btn) btn.click();
      else ta.focus();
      toastFn('已触发进入创角页');
      return;
    }
  } catch (_) {}
  toastFn('当前为独立预览模式：在酒馆中点击会直接翻页至创角向导。');
}

function buildFirewatchLayer(pathD, fill, speed) {
  const wrap = el('div', 'gz-fw-layer');
  wrap.dataset.fwSpeed = String(speed);
  const svg = svgEl('svg', { viewBox: '0 0 1440 440', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  svg.appendChild(svgEl('path', { d: pathD, fill }));
  wrap.appendChild(svg);
  return wrap;
}

export function mountNav({ container, baseUrl = './', onEnterCreator = null, embedded = false } = {}) {
  if (!container) throw new Error('mountNav requires container');
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  ensureStylesheet(base);

  const root = el('div', 'gz-v6-root');
  const shell = el('div', embedded ? 'gz-nav-shell is-embedded' : 'gz-nav-shell');
  const vp = el('div', 'gz-nav-vp');
  const toastEl = el('div', 'gz-toast');
  let toastTimer = 0;
  function toast(msg, bad = false) {
    toastEl.textContent = String(msg);
    toastEl.className = 'gz-toast is-show' + (bad ? ' is-bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2800);
  }

  const kb = createKbModal({ baseUrl: base, useTopWindow: true });
  let counts = { ...DEFAULT_COUNTS };
  let mode = 'laser'; // 'laser' | 'firewatch'
  let megaOpen = false;
  let activeVol = 1; // 默认高亮卷二（商家城节点）
  let rafId = 0;

  function triggerEnter() {
    if (typeof onEnterCreator === 'function') onEnterCreator();
    else defaultEnterCreator(toast);
  }

  // ── 顶部紧凑磨砂栏 + Apple 全宽大菜单 ──
  const topAnchor = el('div', 'gz-top-anchor');
  const navBar = el('header', 'gz-nav-bar');

  const navLeft = el('div', 'gz-nav-left');
  navLeft.appendChild(el('span', 'gz-brand-mark', '蛊'));
  const modeTabs = el('div', 'gz-nav-tabs');
  const btnLaser = el('button', 'gz-nav-tab is-active', '镭射推进');
  btnLaser.type = 'button';
  const btnFw = el('button', 'gz-nav-tab', '山海视差');
  btnFw.type = 'button';
  modeTabs.appendChild(btnLaser);
  modeTabs.appendChild(btnFw);
  navLeft.appendChild(modeTabs);

  const navRight = el('div', 'gz-nav-right');
  const kbBtn = el('button', 'gz-arrow-btn');
  kbBtn.type = 'button';
  kbBtn.setAttribute('aria-expanded', 'false');
  kbBtn.appendChild(document.createTextNode('知识库 '));
  kbBtn.appendChild(el('span', 'gz-chev', '▾'));
  const enterTopBtn = el('button', 'gz-btn is-red', '翻开命簿');
  enterTopBtn.type = 'button';
  enterTopBtn.addEventListener('click', triggerEnter);
  navRight.appendChild(kbBtn);
  navRight.appendChild(enterTopBtn);

  navBar.appendChild(navLeft);
  navBar.appendChild(navRight);

  const mega = el('div', 'gz-apple-mega');
  const megaGrid = el('div', 'gz-mega-grid');
  const megaVeil = el('div', 'gz-mega-veil');

  function setMega(open) {
    megaOpen = open;
    mega.classList.toggle('is-open', open);
    megaVeil.classList.toggle('is-open', open);
    kbBtn.setAttribute('aria-expanded', String(open));
  }
  kbBtn.addEventListener('click', () => setMega(!megaOpen));
  megaVeil.addEventListener('click', () => setMega(false));

  function buildMegaMenu() {
    megaGrid.replaceChildren();
    const cols = [
      {
        title: '原著知识库（iOS 液体玻璃弹开）', big: true,
        items: [
          { cat: 'chars', label: '原著角色志（横向叙事）', sub: `${counts.chars} 位 · 滚轮左收肖像` },
          { cat: 'immortal', label: '仙蛊图鉴', sub: `${counts.immortal} 只六至九转仙蛊` },
          { cat: 'mortal', label: '凡蛊图鉴', sub: `${counts.mortal} 只一至五转凡蛊` },
        ],
      },
      {
        title: '战法与五域档案', big: false,
        items: [
          { cat: 'kills', label: '杀招配方库', sub: `${counts.kills} 记完整与残方` },
          { cat: 'world', label: '五域与修炼设定', sub: `${counts.world} 条基础法则` },
          { cat: 'fanon', label: '二创外挂蛊虫与杀招', sub: `${counts.fanon} 条可选扩展` },
        ],
      },
      {
        title: '直达开局', big: false,
        items: [
          { action: 'enter', label: '翻开命簿 · 进入创角向导', sub: '原创 / 方源 / 沙盒三线' },
          { action: 'scroll-guide', label: '下拉查看 V6 架构总览', sub: '18 阶段自动路由 + C1 迷雾' },
        ],
      },
    ];
    cols.forEach((col) => {
      const box = el('div');
      box.appendChild(el('p', 'gz-mega-title', col.title));
      const ul = el('ul', 'gz-mega-list');
      col.items.forEach((it) => {
        const li = el('li');
        const b = el('button', col.big ? 'gz-mega-big' : 'gz-mega-sub');
        b.type = 'button';
        b.appendChild(el('span', '', it.label));
        b.appendChild(el('small', '', it.sub));
        b.addEventListener('click', () => {
          setMega(false);
          if (it.cat) kb.open(it.cat, b);
          else if (it.action === 'enter') triggerEnter();
          else if (it.action === 'scroll-guide') vp.scrollTo({ top: Math.max(1350, vp.clientHeight * 1.6), behavior: 'smooth' });
        });
        li.appendChild(b);
        ul.appendChild(li);
      });
      box.appendChild(ul);
      megaGrid.appendChild(box);
    });
  }
  mega.appendChild(megaGrid);
  topAnchor.appendChild(navBar);
  topAnchor.appendChild(mega);
  vp.appendChild(topAnchor);

  // ════════════════════════════════════════════════════════════════
  // 方案 B（默认主推）：极细无衬线 + Pearl Glass → Obsidian Glass 长卷
  // ════════════════════════════════════════════════════════════════
  const laserMode = el('div');
  const laserTrack = el('section', 'gz-laser-track');
  const laserSticky = el('div', 'gz-laser-sticky');

  const lightImg = el('img', 'gz-laser-bg');
  lightImg.src = base + 'assets/nav_laser_light.jpg';
  lightImg.alt = '';
  lightImg.setAttribute('aria-hidden', 'true');

  const preHero = el('div', 'gz-laser-pre');
  const preInner = el('div', 'gz-laser-pre-inner');
  const kicker = el('div', 'gz-laser-kicker');
  kicker.appendChild(el('span', 'gz-red-dot'));
  kicker.appendChild(document.createTextNode('命簿行录 · 第六版桌面全景架构'));
  preInner.appendChild(kicker);
  preInner.appendChild(el('h1', 'gz-laser-title', '蛊真人'));
  const hairline = el('div', 'gz-laser-hairline');
  hairline.appendChild(el('i'));
  hairline.appendChild(el('span', 'gz-red-dot'));
  hairline.appendChild(el('i'));
  preInner.appendChild(hairline);
  preInner.appendChild(el('p', 'gz-laser-author', '五域群像沙盒角色卡 · V6.0'));
  preHero.appendChild(preInner);

  const cue = el('div', 'gz-laser-cue');
  cue.appendChild(el('span', '', '向下滚动 · 推入暗场卷首'));
  cue.appendChild(el('span', 'gz-laser-cue-line'));
  preHero.appendChild(cue);

  const blackVeil = el('div', 'gz-laser-veil');
  const darkImg = el('img', 'gz-laser-dark-bg');
  darkImg.src = base + 'assets/nav_laser_dark.jpg';
  darkImg.alt = '';
  darkImg.setAttribute('aria-hidden', 'true');

  const darkPreface = el('div', 'gz-laser-dark-preface');
  const dpBox = el('div');
  dpBox.appendChild(el('h3', '', '落子五域，执掌空窍'));
  dpBox.appendChild(el('p', '', '十八阶段自动时间线路由 · 空窍能源与心声双轨情报迷雾 · 原著与二创外挂共生'));
  darkPreface.appendChild(dpBox);

  laserSticky.appendChild(lightImg);
  laserSticky.appendChild(preHero);
  laserSticky.appendChild(blackVeil);
  laserSticky.appendChild(darkImg);
  laserSticky.appendChild(darkPreface);
  laserTrack.appendChild(laserSticky);

  // 黑底长卷正文
  const darkBody = el('div', 'gz-laser-dark-body');

  // 1. 架构介绍三卡
  const sec1 = el('section', 'gz-dark-sec');
  const k1 = el('div', 'gz-dark-kicker');
  k1.appendChild(el('span', 'gz-red-dot'));
  k1.appendChild(document.createTextNode('一 · 卷首导览与本次重塑'));
  sec1.appendChild(k1);
  sec1.appendChild(el('h2', 'gz-dark-h', '把五域天地、空窍博弈与命簿面板融为一卷'));
  sec1.appendChild(el('p', 'gz-dark-lead', '既可沿原著十八个关键时间节点化身方源重走魔道，也能以原创散修或家族子弟身份在五域夹缝中谋生，或开启沙盒自由推演。桌面端采用外置全屏大面板，楼层正文只留极简冷白排印与单行速览轻壳，不再撑高聊天流。'));
  const g3 = el('div', 'gz-dark-grid-3');
  [
    ['十八阶段 EJS 自动路由', '不再需要手动开关十余张蓝灯时间线。系统在首回合即预读创角阶段，只精确注入当前篇章、对应名场面诗词与路线专属规则，零冗余上下文污染。'],
    ['C1 空窍能源与情报迷雾', '主角空窍细化真元余量、仙元储备、二创特殊能源与伤势状态；在场人物分轨记录对玩家与对他人关系，未交手底牌严格保留未知迷雾，杜绝 AI 透视。'],
    ['方源线核心蛊可自由增删', '原著各卷只装配该阶段最精干的核心常驻蛊，招牌杀招按核心蛊核验即可顺畅推演；同时全面解锁自定义增删原著蛊或二创外挂蛊虫，支持一键恢复默认。'],
  ].forEach(([h, p]) => {
    const c = el('article', 'gz-dark-card');
    c.appendChild(el('h4', '', h));
    c.appendChild(el('p', '', p));
    g3.appendChild(c);
  });
  sec1.appendChild(g3);
  darkBody.appendChild(sec1);

  // 2. 六卷十八阶段时间轴
  const sec2 = el('section', 'gz-dark-sec');
  const k2 = el('div', 'gz-dark-kicker');
  k2.appendChild(el('span', 'gz-red-dot'));
  k2.appendChild(document.createTextNode('二 · 原著六卷 · 十八阶段节点'));
  sec2.appendChild(k2);
  sec2.appendChild(el('h2', 'gz-dark-h', '任选一卷落子，或从青茅山头一步步走至幽天'));
  const arcRail = el('div', 'gz-arc-rail');
  const arcDetail = el('p', 'gz-dark-lead');
  function renderArcRail() {
    arcRail.replaceChildren();
    SIX_VOLUMES.forEach((v, idx) => {
      const btn = el('button', idx === activeVol ? 'gz-arc-node is-focus' : 'gz-arc-node');
      btn.type = 'button';
      btn.appendChild(el('span', '', v.no));
      btn.appendChild(el('strong', '', v.name));
      btn.appendChild(el('span', '', v.stages.split(' · ')[1] || v.stages));
      btn.addEventListener('click', () => { activeVol = idx; renderArcRail(); });
      arcRail.appendChild(btn);
    });
    const cur = SIX_VOLUMES[activeVol];
    arcDetail.textContent = `${cur.no}·${cur.name}（${cur.stages}）：${cur.note}`;
  }
  renderArcRail();
  sec2.appendChild(arcRail);
  sec2.appendChild(arcDetail);
  darkBody.appendChild(sec2);

  // 3. 远程知识库实时指标（点击即刻以 iOS 26 液体玻璃弹出！）
  const sec3 = el('section', 'gz-dark-sec');
  const k3 = el('div', 'gz-dark-kicker');
  k3.appendChild(el('span', 'gz-red-dot'));
  k3.appendChild(document.createTextNode('三 · 全量卷帙（点击任一项弹开液体玻璃知识库）'));
  sec3.appendChild(k3);
  const metricRow = el('div', 'gz-dark-metrics');

  function renderMetrics() {
    metricRow.replaceChildren();
    [
      ['chars', counts.chars, '位原著角色', '打开横向叙事角色志 →'],
      ['immortal', counts.immortal, '只六至九转仙蛊', '查阅仙蛊图鉴 →'],
      ['mortal', counts.mortal, '只一至五转凡蛊', '查阅凡蛊图鉴 →'],
      ['kills', counts.kills, '记杀招与残方', '查阅杀招配方 →'],
      ['fanon', counts.fanon, '项二创外挂扩展', '查阅外挂图鉴 →'],
    ].forEach(([cat, num, lbl, hint]) => {
      const b = el('button', 'gz-dark-metric-btn');
      b.type = 'button';
      b.appendChild(el('span', 'gz-dark-metric-num', num));
      b.appendChild(el('span', 'gz-dark-metric-lbl', lbl));
      b.appendChild(el('span', 'gz-dark-metric-hint', hint));
      b.addEventListener('click', () => kb.open(cat, b));
      metricRow.appendChild(b);
    });
  }
  renderMetrics();
  sec3.appendChild(metricRow);
  darkBody.appendChild(sec3);

  // 4. 结尾入世 CTA
  const sec4 = el('section', 'gz-dark-sec');
  const outro = el('div', 'gz-dark-outro');
  const outCopy = el('div');
  outCopy.style.display = 'grid';
  outCopy.style.gap = '6px';
  outCopy.appendChild(el('h3', 'gz-dark-h', '读完卷首，即刻翻开命簿'));
  outCopy.appendChild(el('p', 'gz-dark-lead', '下一步进入创角向导：选定原创、方源或沙盒线路，校准十八阶段起手，自由增删空窍蛊虫。'));
  const outBtns = el('div');
  outBtns.style.display = 'flex';
  outBtns.style.gap = '10px';
  outBtns.style.flexWrap = 'wrap';
  const kbQuick = el('button', 'gz-btn is-dark-ghost', '先逛角色志');
  kbQuick.type = 'button';
  kbQuick.addEventListener('click', () => kb.open('chars', kbQuick));
  const enterMainBtn = el('button', 'gz-btn is-red', '翻开命簿 · 进入创角 ›');
  enterMainBtn.type = 'button';
  enterMainBtn.addEventListener('click', triggerEnter);
  outBtns.appendChild(kbQuick);
  outBtns.appendChild(enterMainBtn);
  outro.appendChild(outCopy);
  outro.appendChild(outBtns);
  sec4.appendChild(outro);
  darkBody.appendChild(sec4);

  laserMode.appendChild(laserTrack);
  laserMode.appendChild(darkBody);

  // ════════════════════════════════════════════════════════════════
  // 方案 A（加长对比版）：Firewatch 银白山海五层视差
  // ════════════════════════════════════════════════════════════════
  const fwMode = el('div');
  fwMode.hidden = true;
  const fwStage = el('div', 'gz-fw-stage');
  const fwLayers = [
    buildFirewatchLayer('M0,255 Q240,185 480,235 T960,210 T1440,245 L1440,440 L0,440 Z', '#d2dae2', 0.14),
    buildFirewatchLayer('M0,290 Q320,215 640,270 T1200,245 T1440,275 L1440,440 L0,440 Z', '#c1cbd5', 0.28),
    buildFirewatchLayer('M0,330 Q260,275 560,315 T1100,295 T1440,320 L1440,440 L0,440 Z', '#adb9c6', 0.44),
  ];
  fwLayers.forEach((l) => fwStage.appendChild(l));
  const fwTitleLayer = el('div', 'gz-fw-title-layer');
  fwTitleLayer.appendChild(el('h1', 'gz-fw-title', '蛊真人'));
  fwTitleLayer.appendChild(el('p', 'gz-fw-sub', '五域山海视差对照版 · 冷银白极简排印'));
  fwStage.appendChild(fwTitleLayer);

  const fwSheet = el('div', 'gz-fw-sheet');
  const fwRidge = el('div', 'gz-fw-ridge');
  const ridgeSvg = svgEl('svg', { viewBox: '0 0 1440 90', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  ridgeSvg.appendChild(svgEl('path', { d: 'M0,58 Q300,12 680,48 T1440,26 L1440,90 L0,90 Z', fill: '#eaeef1' }));
  fwRidge.appendChild(ridgeSvg);
  fwSheet.appendChild(fwRidge);

  const fwCards = el('div', 'gz-fw-cards');
  [
    ['十八阶段自动路由', '根据创角阶段动态挂载本篇时间线、名场面诗词与路线协议，免去手动开关世界书。'],
    ['空窍细化与心声分轨', '真元、仙元、二创特殊能源一目了然；NPC 区分对玩家与对他人关系，保留底牌迷雾。'],
    ['桌面全屏大面板 + 轻壳', '正文与单行速览极简呈现，重操作统一收进外置单例大面板，手机端保留原有布局。'],
  ].forEach(([h, p]) => {
    const c = el('article', 'gz-glass-card');
    c.appendChild(el('strong', '', h));
    c.appendChild(el('span', 'gz-sub', p));
    fwCards.appendChild(c);
  });
  fwSheet.appendChild(fwCards);

  const fwMetrics = el('div', 'gz-fw-metrics');
  function renderFwMetrics() {
    fwMetrics.replaceChildren();
    [
      ['chars', counts.chars, '原著角色志'],
      ['immortal', counts.immortal, '仙蛊图鉴'],
      ['mortal', counts.mortal, '凡蛊图鉴'],
      ['kills', counts.kills, '杀招配方'],
      ['fanon', counts.fanon, '二创外挂'],
    ].forEach(([cat, num, lbl]) => {
      const b = el('button', 'gz-metric-pill');
      b.type = 'button';
      b.style.textAlign = 'left';
      const nEl = el('strong', '', num);
      nEl.style.fontSize = '26px';
      nEl.style.fontWeight = '300';
      b.appendChild(nEl);
      b.appendChild(el('span', 'gz-sub', lbl + ' →'));
      b.addEventListener('click', () => kb.open(cat, b));
      fwMetrics.appendChild(b);
    });
  }
  renderFwMetrics();
  fwSheet.appendChild(fwMetrics);

  const fwCtaWrap = el('div');
  fwCtaWrap.style.maxWidth = '1060px';
  fwCtaWrap.style.margin = '0 auto';
  fwCtaWrap.style.width = '100%';
  fwCtaWrap.style.display = 'flex';
  fwCtaWrap.style.justifyContent = 'flex-end';
  fwCtaWrap.style.gap = '10px';
  const fwGo = el('button', 'gz-btn is-red', '翻开命簿 · 进入创角 ›');
  fwGo.type = 'button';
  fwGo.addEventListener('click', triggerEnter);
  fwCtaWrap.appendChild(fwGo);
  fwSheet.appendChild(fwCtaWrap);

  fwMode.appendChild(fwStage);
  fwMode.appendChild(fwSheet);

  vp.appendChild(laserMode);
  vp.appendChild(fwMode);
  vp.appendChild(megaVeil);
  shell.appendChild(vp);
  root.appendChild(shell);
  root.appendChild(toastEl);
  container.replaceChildren(root);

  // ── 滚动驱动：零锯齿曝光交融 + 顶栏反色 / Firewatch 视差 ──
  function updateScroll() {
    rafId = 0;
    const y = vp.scrollTop;
    topAnchor.classList.toggle('is-compact', y > 36);
    if (mode === 'laser') {
      const stickyH = laserSticky.clientHeight || 680;
      const trackSpan = Math.max(480, laserTrack.offsetHeight - stickyH);
      const p = Math.max(0, Math.min(1, y / trackSpan));
      const preOp = Math.max(0, 1 - p / 0.42);
      preHero.style.opacity = preOp.toFixed(3);
      preHero.style.transform = `translate3d(0, ${(-p * 36).toFixed(1)}px, 0) scale(${(1 + p * 0.10).toFixed(3)})`;
      lightImg.style.opacity = Math.max(0, 1 - Math.max(0, (p - 0.18) / 0.48)).toFixed(3);
      lightImg.style.transform = `scale(${(1 + p * 0.11).toFixed(3)})`;
      const veilOp = Math.max(0, Math.min(1, (p - 0.20) / 0.42));
      blackVeil.style.opacity = veilOp.toFixed(3);
      const darkImgOp = Math.max(0, Math.min(0.88, (p - 0.38) / 0.46));
      darkImg.style.opacity = darkImgOp.toFixed(3);
      darkImg.style.transform = `scale(${(1.07 - p * 0.07).toFixed(3)})`;
      const prefOp = Math.max(0, Math.min(1, (p - 0.50) / 0.34));
      darkPreface.style.opacity = prefOp.toFixed(3);
      darkPreface.style.transform = `translate3d(0, ${((1 - prefOp) * 26).toFixed(1)}px, 0)`;
      topAnchor.classList.toggle('is-dark-nav', p > 0.42);
    } else {
      topAnchor.classList.remove('is-dark-nav');
      fwLayers.forEach((l) => {
        const spd = parseFloat(l.dataset.fwSpeed || '0.2');
        l.style.transform = `translate3d(0, ${(-y * spd).toFixed(1)}px, 0)`;
      });
      fwTitleLayer.style.transform = `translate3d(0, ${(-y * 0.34).toFixed(1)}px, 0)`;
      fwTitleLayer.style.opacity = Math.max(0, 1 - y / 340).toFixed(3);
    }
  }

  function onScroll() {
    if (!rafId) rafId = requestAnimationFrame(updateScroll);
  }
  vp.addEventListener('scroll', onScroll, { passive: true });

  function setMode(next) {
    mode = next;
    btnLaser.classList.toggle('is-active', mode === 'laser');
    btnFw.classList.toggle('is-active', mode === 'firewatch');
    laserMode.hidden = mode !== 'laser';
    fwMode.hidden = mode !== 'firewatch';
    vp.scrollTop = 0;
    updateScroll();
  }
  btnLaser.addEventListener('click', () => setMode('laser'));
  btnFw.addEventListener('click', () => setMode('firewatch'));

  buildMegaMenu();
  updateScroll();

  // 后台刷新 config.json 最新计数（失败时静默保持默认计数，永不报错）
  (async () => {
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(base + 'config.json', { signal: ctrl.signal, cache: 'force-cache' });
      clearTimeout(tm);
      if (res.ok) {
        const cfg = await res.json();
        if (cfg && cfg.counts) {
          counts = { ...DEFAULT_COUNTS, ...cfg.counts };
          buildMegaMenu();
          renderMetrics();
          renderFwMetrics();
        }
      }
    } catch (_) {}
  })();

  function onKeydown(e) {
    if (e.key === 'Escape') { setMega(false); kb.close(); }
  }
  document.addEventListener('keydown', onKeydown);

  return {
    openKb: kb.open,
    setMode,
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(toastTimer);
      document.removeEventListener('keydown', onKeydown);
      kb.destroy();
      root.remove();
    },
  };
}
