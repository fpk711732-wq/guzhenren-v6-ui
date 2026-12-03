/**
 * 《蛊真人 V6.0》入世创角向导模块 (creator.mjs)
 * - MindMarket 无缝三段开场（SVG 手写落款 → Porcelain Ridge 幕布向上铺满 → 卡片依次淡入）
 * - 三线开局（方源线 / 原创线 / 沙盒线）+ 原著 18 阶段自动校准（数据来自 lib/fy-profiles.json）
 * - 方源线全面解锁自由增删原著蛊/二创外挂蛊 + 一键恢复本篇默认 + 特殊能源选填
 * - 输出 100% 兼容 041_填卡建档协议 与 011_时间线·EJS自动路由 的 <填卡>...</填卡> 报文
 */
import { createKbModal } from './lib/kb-modal.mjs';

const ROUTES = [
  ['方源线', '方源线 · 原著节点', '按十八阶段加载方源本篇精简核心蛊与已核验招牌杀招；已全面解锁自由增删原著蛊或二创外挂蛊，可一键恢复本篇默认。'],
  ['原创线', '原创线 · 五域自拟', '自拟身份、流派与机缘在五域谋生；原著方源作为独立 NPC 随所选阶段在暗处按世界书规则推进。'],
  ['沙盒线', '沙盒线 · 自由推演', '放宽时间线、出身与流派限制，适合跨卷试炼、二创流派与自由构建空窍体系。'],
];

const RANKS = ['一转', '二转', '三转', '四转', '五转', '六转', '七转', '八转', '九转'];
const SUB_REALMS = ['初阶', '中阶', '高阶', '巅峰', '一劫', '二劫', '三劫', '浩劫', '大劫'];
const GU_STATES = ['活跃', '休眠', '虚弱', '受损', '封印'];
const APTITUDES = ['甲等资质', '乙等资质', '丙等资质', '丁等资质', '十绝体', '至尊仙胎'];
const FALLBACK_STAGES = [
  { code: '01_卷1上·重生蛰伏', volume: '卷一·魔性不改', chapter: '卷1上·重生蛰伏', year: '方源15岁', age: '十五岁', identity: '古月山寨学员', life: '蛊师', realm: '一转', subrealm: '初阶', region: '南疆', location: '青茅山古月山寨', condition: '刚刚重生', insights: { '血道': '宗师' }, gus: [['春秋蝉', '六转', '宙道', '休眠'], ['月光蛊', '一转', '光道', '活跃'], ['酒虫', '一转', '食道', '活跃']], kms: [] },
  { code: '05_卷2中·商家城数年', volume: '卷二·魔头出山', chapter: '卷2中·商家城数年', year: '方源约18岁', age: '十八岁', identity: '商家城客卿（化名黑土）', life: '蛊师', realm: '三转', subrealm: '中阶', region: '南疆', location: '南疆·商家城演武场', condition: '初入商家城，力道起步', insights: { '血道': '宗师', '力道': '准大师' }, gus: [['春秋蝉', '六转', '宙道', '休眠'], ['全力以赴蛊', '三转', '力道', '活跃'], ['白豕蛊', '一转', '力道', '活跃'], ['黑豕蛊', '一转', '力道', '活跃'], ['龙象蛊', '三转', '力道', '活跃'], ['苦力蛊', '四转', '力道', '活跃'], ['自力更生蛊', '三转', '力道', '活跃'], ['横冲蛊', '三转', '力道', '活跃'], ['直撞蛊', '三转', '力道', '活跃'], ['骨肉团圆蛊', '三转', '骨道', '活跃']], kms: [{ name: '全力以赴·兽影奔袭', dao: '力道', form: '完整', confirmed: true, required: ['全力以赴蛊', '苦力蛊'], effect: '激发兽力虚影爆发重击', cost: '消耗真元约二成', weakness: '忌持久消耗战' }] },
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

function cleanLine(v) {
  return String(v ?? '').replace(/\r?\n+/g, ' ').trim();
}

function defaultSubmitFillCard(text, toastFn) {
  try {
    const win = (window.parent && window.parent !== window) ? window.parent : window;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'GZ_V6_FILLCARD_SUBMIT', text }, '*');
    }
    const doc = win.document;
    const ta = doc && doc.getElementById('send_textarea');
    const btn = doc && doc.getElementById('send_but');
    if (ta) {
      if (String(ta.value || '').trim()) {
        toastFn('酒馆输入框已有内容，未自动覆盖；已为你展开报文预览，可直接复制。', true);
        return false;
      }
      ta.value = text;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
      if (btn) btn.click();
      else ta.focus();
      toastFn('已发送 <填卡> 入世档案，即将按所选阶段开局！');
      return true;
    }
  } catch (_) {}
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
      toastFn('已复制 <填卡> 报文到剪贴板（独立预览模式）');
      return true;
    }
  } catch (_) {}
  toastFn('已生成 <填卡> 报文，可在下方预览框直接复制。');
  return false;
}

export function mountCreator({ container, baseUrl = './', onSubmitFillCard = null, onBackToNav = null, embedded = false, skipIntro = false } = {}) {
  if (!container) throw new Error('mountCreator requires container');
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  ensureStylesheet(base);

  const root = el('div', 'gz-v6-root');
  const stageEl = el('div', embedded ? 'gz-cr-stage is-embedded' : 'gz-cr-stage');
  const toastEl = el('div', 'gz-toast');
  let toastTimer = 0;
  function toast(msg, bad = false) {
    toastEl.textContent = String(msg);
    toastEl.className = 'gz-toast is-show' + (bad ? ' is-bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 3000);
  }

  const kb = createKbModal({ baseUrl: base, mountRoot: root });
  let introTimers = [];
  let profiles = null;
  let stages = FALLBACK_STAGES.slice();
  let previewOpen = false;
  let megaOpen = false;

  const form = {
    line: '方源线',
    stageCode: '05_卷2中·商家城数年',
    name: '方源',
    alias: '黑土',
    gender: '男',
    age: '十八岁',
    origin: '南疆青茅山古月山寨',
    identity: '商家城客卿（化名黑土）',
    aptitude: '丙等资质',
    constitution: '无特殊体质',
    school: '血道（前世感悟）、力道',
    tianwai: '半个天外之魔（魂穿）',
    appearance: '黑发黑瞳，面容普通而干净，五官端正，神情沉静',
    note: '',
    life: '蛊师',
    realm: '三转',
    subrealm: '中阶',
    bengu: '春秋蝉（六转·休眠）',
    insights: '血道：宗师；力道：准大师',
    year: '方源约18岁',
    region: '南疆',
    location: '南疆·商家城演武场',
    condition: '初入商家城，力道起步',
    stones: '800',
    specialEnergy: '',
    goal: '',
    landing: '',
    gus: [],
    kms: [],
  };

  function findStage(code) {
    return stages.find((s) => s.code === code) || stages[0];
  }

  function applyStageDefaults(code, forceIdentity = false) {
    const st = findStage(code);
    if (!st) return;
    form.stageCode = st.code;
    form.year = st.year || '';
    form.region = st.region || '南疆';
    form.location = st.location || '';
    form.condition = st.condition || '';
    if (form.line === '方源线' || forceIdentity) {
      const sh = (profiles && profiles.shared) || {};
      const aliases = (profiles && profiles.aliases) || {};
      form.name = sh.name || '方源';
      form.alias = aliases[st.code] !== undefined ? aliases[st.code] : '';
      form.gender = sh.gender || '男';
      form.age = st.age || '十八岁';
      form.origin = sh.origin || '南疆青茅山古月山寨';
      form.identity = st.identity || '散修';
      form.aptitude = st.aptitude || sh.aptitude || '丙等资质';
      form.constitution = st.constitution || sh.constitution || '无特殊体质';
      form.school = st.school || sh.school || '力道';
      form.tianwai = st.tianwai || sh.tianwai || '半个天外之魔（魂穿）';
      form.appearance = st.appearance || sh.appearance || '';
      form.life = st.life || (['六转', '七转', '八转', '九转'].includes(st.realm) ? '蛊仙' : '蛊师');
      form.realm = st.realm || '三转';
      form.subrealm = st.subrealm || '中阶';
      form.bengu = st.bengu || (sh.bengu ? sh.bengu + '（六转·休眠）' : '春秋蝉');
      const ins = st.insights || {};
      form.insights = Object.entries(ins).map(([k, v]) => `${k}：${v}`).join('；');
      form.gus = (st.gus || []).map((g) => ({
        name: g[0] || '', turn: g[1] || '三转', dao: g[2] || '其他', state: g[3] || '活跃', storage: '空窍', source: '原著本篇',
      }));
      form.kms = (st.kms || []).map((k) => ({
        name: k.name || '', dao: k.dao || '', form: k.form || '完整', confirmed: k.confirmed !== false,
        required: Array.isArray(k.required) ? k.required.slice() : [],
        effect: k.effect || '', cost: k.cost || '', weakness: k.weakness || '',
      }));
      form.goal = st.goal || '';
    }
  }

  function applyOriginalPreset() {
    form.name = '沈砚';
    form.alias = '';
    form.gender = '男';
    form.age = '十七岁';
    form.origin = '南疆商队遗孤';
    form.identity = '南疆散修';
    form.aptitude = '乙等资质';
    form.constitution = '无特殊体质';
    form.school = '力道';
    form.tianwai = '否';
    form.appearance = '眉目沉稳，青灰劲装，指节有常年习武老茧';
    form.life = '蛊师';
    form.realm = '二转';
    form.subrealm = '高阶';
    form.bengu = '青铜皮蛊（二转·活跃）';
    form.insights = '力道：普通';
    form.stones = '300';
    form.gus = [
      { name: '青铜皮蛊', turn: '二转', dao: '力道', state: '活跃', storage: '空窍', source: '自拟开局' },
      { name: '白豕蛊', turn: '一转', dao: '力道', state: '活跃', storage: '空窍', source: '自拟开局' },
      { name: '地听肉耳草', turn: '二转', dao: '信道', state: '活跃', storage: '空窍', source: '自拟开局' },
    ];
    form.kms = [];
  }

  applyStageDefaults(form.stageCode, true);

  function buildFillCardText() {
    const st = findStage(form.stageCode);
    const lines = [];
    const add = (label, val) => { const t = cleanLine(val); if (t) lines.push('  ' + label + '：' + t); };
    lines.push('<填卡>');
    lines.push('【入世档案｜' + (cleanLine(form.name) || '无名') + '】');
    add('线路', form.line);
    lines.push('身份：');
    add('姓名', form.name); add('化名', form.alias); add('性别', form.gender); add('年龄', form.age);
    add('出身', form.origin); add('身份', form.identity); add('资质', form.aptitude);
    add('体质', form.constitution); add('流派', form.school); add('天外之魔', form.tianwai);
    add('外貌', form.appearance); add('备注', form.note);
    lines.push('修为：');
    const isImmortal = ['六转', '七转', '八转', '九转'].includes(form.realm);
    add('生命层次', isImmortal ? '蛊仙' : (form.life || '蛊师'));
    add('境界', form.realm); add('小境界', form.subrealm); add('本命蛊', form.bengu);
    if (cleanLine(form.insights)) {
      lines.push('流派境界：');
      form.insights.split(/[；;，,]/).map((x) => x.trim()).filter(Boolean).forEach((seg) => {
        const parts = seg.split(/[：:]/);
        if (parts.length >= 2) add(parts[0].trim(), parts.slice(1).join('：').trim());
        else lines.push('  ' + seg);
      });
    }
    lines.push('剧情阶段：');
    add('当前阶段', st ? st.code : form.stageCode);
    add('当前章节', st ? st.chapter : '');
    add('纪年', form.year);
    lines.push('时间地点：');
    add('当前地点', form.location); add('所在区域', form.region); add('场景', form.condition);
    lines.push('窍藏：');
    add('类型', isImmortal ? '仙窍' : '凡窍');
    add('真元余量', isImmortal ? '仙窍饱满' : '十成（100%）');
    if (cleanLine(form.specialEnergy)) add('特殊能源', form.specialEnergy);
    lines.push('资源：');
    add('元石', form.stones || '0');
    if (form.gus.length) {
      lines.push('持有蛊虫：');
      form.gus.forEach((g) => {
        lines.push('  — ' + [g.name, g.turn, g.dao, g.state || '活跃', g.storage || '空窍', g.source || '自选'].map(cleanLine).filter(Boolean).join('｜'));
      });
    }
    if (form.kms.length) {
      lines.push('杀招：');
      form.kms.forEach((k) => {
        lines.push('  — ' + [
          k.name, k.form || '完整', k.dao, (k.required || []).join('、'),
          k.confirmed ? '构成已核' : '构成待核', k.effect, k.cost, k.weakness,
        ].map(cleanLine).filter(Boolean).join('｜'));
      });
    }
    lines.push('任务：');
    add('当前任务', form.goal);
    add('开局补充', form.landing);
    lines.push('</填卡>');
    return lines.join('\n');
  }

  // ── 第 1 幕：MindMarket 手写落款 SVG（保持 forwards 留在底层，幕布无缝覆上零卡顿） ──
  const sigStage = el('div', 'gz-sig-stage');
  const sigInner = el('div', 'gz-sig-inner');
  const sigSvg = svgEl('svg', { class: 'gz-sig-svg', viewBox: '0 0 320 124', 'aria-hidden': 'true' });
  const sigStroke = svgEl('path', {
    class: 'gz-sig-stroke',
    d: 'M34,76 C52,32 82,28 96,64 C110,98 144,96 164,52 C180,18 206,30 218,64 C230,94 260,84 282,48',
  });
  const sigDot = svgEl('circle', { class: 'gz-sig-red', cx: '292', cy: '44', r: '5.5' });
  sigSvg.appendChild(sigStroke);
  sigSvg.appendChild(sigDot);
  const sigLbl = el('div', 'gz-sig-label', '命簿初开 · 落子五域');
  sigInner.appendChild(sigSvg);
  sigInner.appendChild(sigLbl);
  sigStage.appendChild(sigInner);

  const skipBtn = el('button', 'gz-btn gz-cr-skip', '跳过动画');
  skipBtn.type = 'button';

  // ── 第 2 幕：Porcelain Ridge 向上幕布 + 创角主界面 ──
  const curtain = el('div', 'gz-cr-curtain');
  curtain.style.backgroundImage = `url('${base}assets/creator_bg.jpg')`;

  // 顶部紧凑导航栏 + Apple 大菜单
  const topAnchor = el('div', 'gz-top-anchor');
  const navBar = el('header', 'gz-nav-bar');
  const navLeft = el('div', 'gz-nav-left');
  navLeft.appendChild(el('span', 'gz-brand-mark', '蛊'));
  const routeTabs = el('div', 'gz-nav-tabs');
  const routeBtns = new Map();
  ROUTES.forEach(([id]) => {
    const b = el('button', id === form.line ? 'gz-nav-tab is-active' : 'gz-nav-tab', id);
    b.type = 'button';
    b.addEventListener('click', () => {
      form.line = id;
      if (id === '方源线') applyStageDefaults(form.stageCode, true);
      else if (form.name === '方源') applyOriginalPreset();
      syncAllUI();
    });
    routeBtns.set(id, b);
    routeTabs.appendChild(b);
  });
  navLeft.appendChild(routeTabs);

  const navRight = el('div', 'gz-nav-right');
  const kbBtn = el('button', 'gz-arrow-btn');
  kbBtn.type = 'button';
  kbBtn.setAttribute('aria-expanded', 'false');
  kbBtn.appendChild(document.createTextNode('查资料库 '));
  kbBtn.appendChild(el('span', 'gz-chev', '▾'));
  const replayBtn = el('button', 'gz-btn', '重播入场');
  replayBtn.type = 'button';
  navRight.appendChild(kbBtn);
  navRight.appendChild(replayBtn);
  if (typeof onBackToNav === 'function') {
    const backBtn = el('button', 'gz-btn', '返回卷首');
    backBtn.type = 'button';
    backBtn.addEventListener('click', onBackToNav);
    navRight.appendChild(backBtn);
  }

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

  [
    { title: '创角速查图鉴（iOS 液体玻璃）', big: true, items: [['chars', '原著角色志', '查出身与时间线'], ['immortal', '仙蛊图鉴', '查六至九转仙蛊'], ['mortal', '凡蛊图鉴', '查一至五转凡蛊']] },
    { title: '杀招与外挂参考', big: false, items: [['kills', '杀招配方库', '核对核心蛊需求'], ['world', '五域设定库', '查流派与境界'], ['fanon', '二创外挂图鉴', '220 条可选蛊与杀招']] },
  ].forEach((col) => {
    const box = el('div');
    box.appendChild(el('p', 'gz-mega-title', col.title));
    const ul = el('ul', 'gz-mega-list');
    col.items.forEach(([cat, label, sub]) => {
      const li = el('li');
      const b = el('button', col.big ? 'gz-mega-big' : 'gz-mega-sub');
      b.type = 'button';
      b.appendChild(el('span', '', label));
      b.appendChild(el('small', '', sub));
      b.addEventListener('click', () => { setMega(false); kb.open(cat, b); });
      li.appendChild(b);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    megaGrid.appendChild(box);
  });
  mega.appendChild(megaGrid);
  topAnchor.appendChild(navBar);
  topAnchor.appendChild(mega);
  curtain.appendChild(topAnchor);

  // ── 创角双栏内容区 ──
  const scrollWrap = el('div', 'gz-cr-scroll');
  const grid = el('div', 'gz-cr-grid');

  // 左栏：线路说明 + 18 阶段 + 核心档案表单
  const leftCol = el('div');
  leftCol.style.display = 'grid';
  leftCol.style.gap = '14px';

  const heroBox = el('div', 'gz-seq-el');
  heroBox.dataset.seq = '1';
  const heroTitle = el('h1', '', '方源线 · 原著节点');
  heroTitle.style.margin = '0 0 6px';
  heroTitle.style.fontSize = '28px';
  heroTitle.style.fontWeight = '700';
  const heroDesc = el('p', 'gz-sub', '');
  heroDesc.style.margin = '0';
  heroDesc.style.fontSize = '13px';
  heroBox.appendChild(heroTitle);
  heroBox.appendChild(heroDesc);
  leftCol.appendChild(heroBox);

  const loadNotice = el('div', 'gz-glass-card');
  loadNotice.hidden = true;
  leftCol.appendChild(loadNotice);

  const formCard = el('section', 'gz-glass-card gz-seq-el');
  formCard.dataset.seq = '2';

  const fGrid = el('div', 'gz-cr-form-grid');
  const inputs = {};

  function addField(key, label, { type = 'text', options = null, full = false, required = false, placeholder = '' } = {}) {
    const wrap = el('label', full ? 'gz-cr-field is-full' : 'gz-cr-field');
    const lbl = el('span', 'gz-cr-label');
    lbl.appendChild(document.createTextNode(label));
    if (required) lbl.appendChild(el('em', '', '*'));
    wrap.appendChild(lbl);
    let ctrl;
    if (type === 'select') {
      ctrl = el('select', 'gz-cr-select');
      (options || []).forEach((opt) => {
        const o = document.createElement('option');
        o.value = typeof opt === 'string' ? opt : opt.value;
        o.textContent = typeof opt === 'string' ? opt : opt.label;
        ctrl.appendChild(o);
      });
      ctrl.addEventListener('change', () => {
        form[key] = ctrl.value;
        if (key === 'stageCode') {
          applyStageDefaults(ctrl.value, form.line === '方源线');
          syncAllUI();
        } else {
          refreshPreview();
        }
      });
    } else if (type === 'textarea') {
      ctrl = el('textarea', 'gz-cr-textarea');
      ctrl.placeholder = placeholder;
      ctrl.addEventListener('input', () => { form[key] = ctrl.value; refreshPreview(); });
    } else {
      ctrl = el('input', 'gz-cr-input-rect');
      ctrl.type = 'text';
      ctrl.placeholder = placeholder;
      ctrl.addEventListener('input', () => { form[key] = ctrl.value; refreshPreview(); });
    }
    inputs[key] = ctrl;
    wrap.appendChild(ctrl);
    fGrid.appendChild(wrap);
  }

  addField('stageCode', '开局剧情阶段（18 阶段自动路由）', { type: 'select', options: stages.map((s) => ({ value: s.code, label: `${s.code}（${s.realm}·${s.subrealm}）` })), full: true, required: true });
  addField('name', '姓名', { required: true, placeholder: '例如：方源 / 沈砚' });
  addField('alias', '化名 / 称号', { placeholder: '如：黑土、常山阴（选填）' });
  addField('realm', '修为境界', { type: 'select', options: RANKS, required: true });
  addField('subrealm', '小境界 / 劫数', { type: 'select', options: SUB_REALMS });
  addField('aptitude', '资质', { type: 'select', options: APTITUDES });
  addField('school', '主修流派', { placeholder: '如：力道、血道、宙道' });
  addField('bengu', '本命蛊', { required: true, placeholder: '如：春秋蝉（六转·休眠）' });
  addField('location', '当前落点', { placeholder: '如：南疆·商家城演武场' });
  addField('identity', '当前身份', { placeholder: '家族子弟 / 散修 / 商家城客卿' });
  addField('stones', '起手元石', { placeholder: '如：800' });
  addField('specialEnergy', '二创特殊能源（选填）', { full: true, placeholder: '选填：如 定力 88% / 卦元八成 / 体力充沛（二创外挂用）' });
  addField('landing', '开局执念 / 补充说明', { type: 'textarea', full: true, placeholder: '可补充外貌细节、性格倾向、开局即时行动或与特定人物的关系…' });

  formCard.appendChild(fGrid);
  leftCol.appendChild(formCard);

  // 右栏：持有蛊虫（自由增删） + 核心核验杀招 + 发送落笔
  const rightCol = el('div');
  rightCol.style.display = 'grid';
  rightCol.style.gap = '14px';

  // 卡 1：持有蛊虫
  const guCard = el('section', 'gz-glass-card gz-seq-el');
  guCard.dataset.seq = '3';
  const guHead = el('div');
  guHead.style.display = 'flex';
  guHead.style.alignItems = 'center';
  guHead.style.justifyContent = 'space-between';
  guHead.style.gap = '8px';
  const guTitle = el('strong', '', '持有蛊虫配置');
  const guHeadBtns = el('div');
  guHeadBtns.style.display = 'flex';
  guHeadBtns.style.gap = '6px';
  const guResetBtn = el('button', 'gz-btn', '恢复本篇默认');
  guResetBtn.type = 'button';
  guResetBtn.style.minHeight = '28px';
  guResetBtn.style.padding = '2px 10px';
  guResetBtn.addEventListener('click', () => {
    applyStageDefaults(form.stageCode, true);
    syncAllUI();
    toast('已恢复当前阶段原著默认核心蛊配置');
  });
  const guKbBtn = el('button', 'gz-btn', '图鉴查蛊');
  guKbBtn.type = 'button';
  guKbBtn.style.minHeight = '28px';
  guKbBtn.style.padding = '2px 10px';
  guKbBtn.addEventListener('click', () => kb.open('mortal', guKbBtn));
  guHeadBtns.appendChild(guResetBtn);
  guHeadBtns.appendChild(guKbBtn);
  guHead.appendChild(guTitle);
  guHead.appendChild(guHeadBtns);
  guCard.appendChild(guHead);

  const guTags = el('div', 'gz-gu-tags');
  guCard.appendChild(guTags);

  const guAddRow = el('div', 'gz-gu-add-row');
  const guNameIn = el('input', 'gz-cr-input-rect');
  guNameIn.placeholder = '输入原著蛊或二创蛊名（如：天与暴君蛊）';
  const guRankSel = el('select', 'gz-cr-select');
  RANKS.forEach((r) => { const o = document.createElement('option'); o.value = r; o.textContent = r; guRankSel.appendChild(o); });
  guRankSel.value = '三转';
  const guStateSel = el('select', 'gz-cr-select');
  GU_STATES.forEach((s) => { const o = document.createElement('option'); o.value = s; o.textContent = s; guStateSel.appendChild(o); });
  const guAddBtn = el('button', 'gz-btn is-black', '＋ 加入');
  guAddBtn.type = 'button';
  function addGu() {
    const nm = cleanLine(guNameIn.value);
    if (!nm) { toast('请先输入蛊虫名称', true); return; }
    form.gus.push({ name: nm, turn: guRankSel.value, dao: '自选', state: guStateSel.value, storage: '空窍', source: '自选添加' });
    guNameIn.value = '';
    renderGuAndKm();
    refreshPreview();
    toast(`已加入空窍：${nm}（${guRankSel.value}）`);
  }
  guAddBtn.addEventListener('click', addGu);
  guNameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addGu(); } });
  guAddRow.appendChild(guNameIn);
  guAddRow.appendChild(guRankSel);
  guAddRow.appendChild(guStateSel);
  guAddRow.appendChild(guAddBtn);
  guCard.appendChild(guAddRow);
  rightCol.appendChild(guCard);

  // 卡 2：本阶段杀招核验
  const kmCard = el('section', 'gz-glass-card gz-seq-el');
  kmCard.dataset.seq = '4';
  const kmTitle = el('strong', '', '本阶段招牌杀招（核心蛊核验）');
  kmCard.appendChild(kmTitle);
  const kmList = el('div', 'gz-km-list');
  kmCard.appendChild(kmList);
  rightCol.appendChild(kmCard);

  // 卡 3：校验与落笔入世
  const actCard = el('section', 'gz-glass-card gz-seq-el');
  actCard.dataset.seq = '5';
  const checkNote = el('div', 'gz-sub', '');
  const btnRow = el('div');
  btnRow.style.display = 'flex';
  btnRow.style.gap = '8px';
  btnRow.style.flexWrap = 'wrap';
  const prevToggleBtn = el('button', 'gz-btn', '查看 <填卡> 报文');
  prevToggleBtn.type = 'button';
  const copyBtn = el('button', 'gz-btn', '复制报文');
  copyBtn.type = 'button';
  const submitBtn = el('button', 'gz-btn is-red', '落笔入世 · 发送建档 ›');
  submitBtn.type = 'button';
  submitBtn.style.marginLeft = 'auto';

  const previewBox = el('textarea', 'gz-cr-preview');
  previewBox.readOnly = true;
  previewBox.hidden = true;

  prevToggleBtn.addEventListener('click', () => {
    previewOpen = !previewOpen;
    previewBox.hidden = !previewOpen;
    prevToggleBtn.textContent = previewOpen ? '收起报文预览' : '查看 <填卡> 报文';
    refreshPreview();
  });
  copyBtn.addEventListener('click', () => {
    const txt = buildFillCardText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => toast('已复制 <填卡> 报文到剪贴板'), () => toast('复制失败，请展开报文手动复制', true));
    } else {
      previewOpen = true;
      previewBox.hidden = false;
      previewBox.value = txt;
      previewBox.select();
      toast('已选中报文，请按 Ctrl+C 复制');
    }
  });
  submitBtn.addEventListener('click', () => {
    const missing = [];
    if (!cleanLine(form.name)) missing.push('姓名');
    if (!cleanLine(form.realm)) missing.push('修为境界');
    if (!cleanLine(form.bengu)) missing.push('本命蛊');
    if (missing.length) {
      toast('请先补全必填项：' + missing.join('、'), true);
      return;
    }
    const txt = buildFillCardText();
    if (typeof onSubmitFillCard === 'function') onSubmitFillCard(txt);
    else {
      const ok = defaultSubmitFillCard(txt, toast);
      if (!ok) {
        previewOpen = true;
        previewBox.hidden = false;
        previewBox.value = txt;
      }
    }
  });

  btnRow.appendChild(prevToggleBtn);
  btnRow.appendChild(copyBtn);
  btnRow.appendChild(submitBtn);
  actCard.appendChild(checkNote);
  actCard.appendChild(btnRow);
  actCard.appendChild(previewBox);
  rightCol.appendChild(actCard);

  grid.appendChild(leftCol);
  grid.appendChild(rightCol);
  scrollWrap.appendChild(grid);
  curtain.appendChild(scrollWrap);

  stageEl.appendChild(sigStage);
  stageEl.appendChild(curtain);
  stageEl.appendChild(skipBtn);
  root.appendChild(stageEl);
  root.appendChild(megaVeil);
  root.appendChild(toastEl);
  container.replaceChildren(root);

  function renderGuAndKm() {
    guTitle.textContent = `持有蛊虫配置（${form.gus.length} 只 · 可自由增删）`;
    guResetBtn.hidden = form.line !== '方源线';
    guTags.replaceChildren();
    if (!form.gus.length) {
      guTags.appendChild(el('span', 'gz-sub', '当前空窍尚无蛊虫，请在下方输入蛊名添加。'));
    } else {
      form.gus.forEach((g, idx) => {
        const pill = el('span', 'gz-gu-pill');
        pill.appendChild(document.createTextNode(g.name));
        pill.appendChild(el('small', '', `${g.turn}${g.state && g.state !== '活跃' ? '·' + g.state : ''}`));
        const rm = el('button', '', '×');
        rm.type = 'button';
        rm.title = `移出 ${g.name}`;
        rm.setAttribute('aria-label', `移出 ${g.name}`);
        rm.addEventListener('click', () => {
          form.gus.splice(idx, 1);
          renderGuAndKm();
          refreshPreview();
        });
        pill.appendChild(rm);
        guTags.appendChild(pill);
      });
    }

    kmTitle.textContent = `本阶段杀招核验（${form.kms.length} 记）`;
    kmList.replaceChildren();
    if (!form.kms.length) {
      kmList.appendChild(el('div', 'gz-sub', '当前尚未登记招牌杀招；进入剧情后可随时按持有蛊虫推演新杀招。'));
    } else {
      form.kms.forEach((k) => {
        const row = el('div', 'gz-km-row');
        const left = el('div');
        left.appendChild(el('strong', '', k.name));
        left.appendChild(el('span', 'gz-sub', ' · 核心：' + ((k.required || []).join('、') || '见描述')));
        const badge = el('span', k.confirmed ? 'gz-pill-tag' : 'gz-pill-tag is-dormant', k.confirmed ? '核心已核' : '待核验');
        row.appendChild(left);
        row.appendChild(badge);
        kmList.appendChild(row);
      });
    }
  }

  function refreshPreview() {
    const missing = [];
    if (!cleanLine(form.name)) missing.push('姓名');
    if (!cleanLine(form.realm)) missing.push('修为境界');
    if (!cleanLine(form.bengu)) missing.push('本命蛊');
    checkNote.textContent = missing.length
      ? `待补全必填项：${missing.join('、')}`
      : `已就绪 · ${form.line} · ${form.stageCode} · ${form.gus.length} 只蛊虫`;
    if (previewOpen) previewBox.value = buildFillCardText();
  }

  function rebuildStageOptions() {
    const sel = inputs.stageCode;
    if (!sel) return;
    sel.replaceChildren();
    stages.forEach((s) => {
      const o = document.createElement('option');
      o.value = s.code;
      o.textContent = `${s.code}（${s.realm}${s.subrealm ? '·' + s.subrealm : ''}）`;
      sel.appendChild(o);
    });
    sel.value = form.stageCode;
  }

  function syncAllUI() {
    const rMeta = ROUTES.find(([id]) => id === form.line) || ROUTES[0];
    heroTitle.textContent = rMeta[1];
    heroDesc.textContent = rMeta[2];
    routeBtns.forEach((b, id) => b.classList.toggle('is-active', id === form.line));
    Object.entries(inputs).forEach(([k, ctrl]) => {
      if (form[k] !== undefined && ctrl.value !== String(form[k])) ctrl.value = String(form[k]);
    });
    renderGuAndKm();
    refreshPreview();
  }

  // ── MindMarket 无缝三段开场控制 ──
  function clearIntroTimers() {
    introTimers.forEach(clearTimeout);
    introTimers = [];
  }
  function finishIntroInstant() {
    clearIntroTimers();
    sigStroke.classList.add('is-drawn');
    sigDot.classList.add('is-drawn');
    sigLbl.classList.add('is-drawn');
    stageEl.classList.add('is-curtain-up', 'is-ready');
  }
  function playIntro() {
    clearIntroTimers();
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (skipIntro || reduced) { finishIntroInstant(); return; }
    stageEl.classList.remove('is-curtain-up', 'is-ready');
    sigStroke.classList.remove('is-drawn');
    sigDot.classList.remove('is-drawn');
    sigLbl.classList.remove('is-drawn');
    void sigStroke.getBoundingClientRect();
    sigStroke.classList.add('is-drawn');
    sigDot.classList.add('is-drawn');
    sigLbl.classList.add('is-drawn');
    introTimers.push(setTimeout(() => stageEl.classList.add('is-curtain-up'), 760));
    introTimers.push(setTimeout(() => stageEl.classList.add('is-ready'), 1240));
  }

  skipBtn.addEventListener('click', finishIntroInstant);
  replayBtn.addEventListener('click', () => { skipIntro = false; playIntro(); });

  // ── 加载远程 lib/fy-profiles.json（8000ms 超时 + 重试降级） ──
  async function loadProfiles() {
    loadNotice.hidden = true;
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(base + 'lib/fy-profiles.json', { signal: ctrl.signal, cache: 'force-cache' });
      clearTimeout(tm);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data && Array.isArray(data.stages) && data.stages.length) {
        profiles = data;
        stages = data.stages;
        rebuildStageOptions();
        applyStageDefaults(form.stageCode, form.line === '方源线');
        syncAllUI();
      }
    } catch (err) {
      loadNotice.replaceChildren();
      loadNotice.appendChild(el('strong', '', '十八阶段原著配置拉取超时，已切回精简离线预设'));
      loadNotice.appendChild(el('span', 'gz-sub', '你仍可照常填写并发送 <填卡> 建档；网络恢复后点此重试完整 18 阶段预设。'));
      const retry = el('button', 'gz-btn', '重试拉取 18 阶段预设');
      retry.type = 'button';
      retry.style.justifySelf = 'start';
      retry.addEventListener('click', loadProfiles);
      loadNotice.appendChild(retry);
      loadNotice.hidden = false;
    }
  }

  syncAllUI();
  playIntro();
  loadProfiles();

  function onKeydown(e) {
    if (e.key === 'Escape') { setMega(false); kb.close(); }
  }
  document.addEventListener('keydown', onKeydown);

  return {
    openKb: kb.open,
    replayIntro: playIntro,
    buildFillCardText,
    destroy() {
      clearIntroTimers();
      clearTimeout(toastTimer);
      document.removeEventListener('keydown', onKeydown);
      kb.destroy();
      root.remove();
    },
  };
}
