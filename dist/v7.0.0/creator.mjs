/**
 * 《蛊真人 V6.0.1》入世创角向导模块 (creator.mjs)
 * - 修复顶层知识库挂载与大菜单遮罩层级（彻底杜绝只剩模糊背板）
 * - 修复强制亮色表单配色（杜绝暗色宿主下 select 选项悬停变白）
 * - 全面扩充创角维度：一转至九转完整开局、特殊体质/天外之魔/流派境界、六转以上仙窍完整自定义（类型/概况/道痕/仙蛊屋/福地产出）
 * - 新增「根据现有蛊虫推演开局杀招」：支持智能扫描 395 记原著杀招 + 220 条二创外挂，也支持勾选现有核心蛊自创或委托 AI 首回合现场推演
 */
import { createKbModal, resolveTopWindow, ensureStylesheetInDoc } from './lib/kb-modal.mjs';

const ROUTES = [
  ['方源线', '方源线 · 原著节点', '按十八阶段校准方源身份与精简核心蛊；已全面解锁自由增删原著/二创蛊、六转仙窍自定义与据蛊推演杀招。'],
  ['原创线', '原创线 · 五域自拟', '自拟身份、修为（支持凡人至九转蛊仙开局）、仙窍与蛊虫体系；原著方源作为独立 NPC 随阶段在暗处推进。'],
  ['沙盒线', '沙盒线 · 自由推演', '放宽时间线、出身、仙窍与二创流派限制，适合直接六转开局、二创外挂试炼与自创杀招构筑。'],
];

const RANKS = ['凡人', '一转', '二转', '三转', '四转', '五转', '六转', '七转', '八转', '九转'];
const IMMORTAL_RANKS = new Set(['六转', '七转', '八转', '九转']);
const MORTAL_SUBS = ['无', '初阶', '中阶', '高阶', '巅峰'];
const IMMORTAL_SUBS = ['初晋蛊仙', '一地灾', '二地灾', '一次天劫', '二次天劫', '浩劫', '万劫', '亚仙尊', '尊者'];
const LIFE_TIERS = ['凡人', '蛊师', '蛊仙', '仙僵', '尊者'];
const GENDERS = ['男', '女', '无 / 特殊'];
const APTITUDES = ['甲等资质', '乙等资质', '丙等资质', '丁等资质', '十绝体', '至尊仙胎', '无窍凡人'];
const CONSTITUTIONS = [
  '无特殊体质', '太日阳莽体', '古月阴荒体', '北冥冰魄体', '森海轮回体',
  '炎煌雷泽体', '万金妙华体', '大力真武体', '逍遥智心体', '厚土元央体',
  '宇宙大衍体', '纯梦求真体', '仙僵之躯', '至尊仙体', '纯粹肉身特化（二创）',
];
const PALETTE_KEY = 'gzr-v7:palette';
const ERA_PRESETS = [
  ['方源出生前 100 年', '方源出生前 100 年'],
  ['方源出生前 500 年', '方源出生前 500 年'],
  ['三王时代', '三王时代（方源出生前数百年）'],
  ['中古 · 巨阳时代', '中古时代 · 巨阳仙尊年间'],
  ['上古 / 太古纪元', '太古时代 · 异人林立'],
];
const HALO_STYLES = ['大贤者', '原著智道推演', '毒舌军师', '自定义风格'];
const CUSTOM_ERA_CODE = '00_沙盒自定义纪元';
const TIANWAI_OPTS = ['否（五域本地人）', '半个天外之魔（魂穿）', '完整天外之魔'];
const REGIONS = ['南疆', '北原', '中洲', '东海', '西漠', '太古两黑天', '仙窍福地内'];
const APERTURE_TYPES = ['凡人空窍', '下等福地', '中等福地', '上等福地', '超级福地', '洞天', '死窍（仙僵）', '至尊仙窍'];
const GU_STATES = ['活跃', '休眠', '虚弱', '受损', '封印'];
const KM_DIRS = ['攻伐', '防御', '遁术', '侦查', '治疗', '辅助', '战场杀招', '炼道/智道'];

const FALLBACK_STAGES = [
  { code: '01_卷1上·重生蛰伏', volume: '卷一·魔性不改', chapter: '卷1上·重生蛰伏', year: '方源15岁', age: '十五岁', identity: '古月山寨学员', life: '蛊师', realm: '一转', subrealm: '初阶', region: '南疆', location: '青茅山古月山寨', condition: '刚刚重生', insights: { '血道': '宗师' }, gus: [['春秋蝉', '六转', '宙道', '休眠'], ['月光蛊', '一转', '光道', '活跃'], ['酒虫', '一转', '食道', '活跃']], kms: [] },
  { code: '05_卷2中·商家城数年', volume: '卷二·魔头出山', chapter: '卷2中·商家城数年', year: '方源约18岁', age: '十八岁', identity: '商家城客卿（化名黑土）', life: '蛊师', realm: '三转', subrealm: '中阶', region: '南疆', location: '商家城演武场', condition: '初入商家城，力道起步', insights: { '血道': '宗师', '力道': '准大师' }, gus: [['春秋蝉', '六转', '宙道', '休眠'], ['全力以赴蛊', '三转', '力道', '活跃'], ['苦力蛊', '四转', '力道', '活跃'], ['自力更生蛊', '三转', '力道', '活跃']], kms: [{ name: '全力以赴', dao: '力道', form: '完整', confirmed: true, required: ['全力以赴蛊', '苦力蛊'], effect: '激发兽力虚影爆发重击', cost: '每次约2%真元', weakness: '忌拉长消耗战' }] },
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

function cleanLine(v) {
  return String(v ?? '').replace(/\r?\n+/g, ' ').trim();
}

function guessRankFromTag(tag, body) {
  const txt = `${tag || ''} ${body || ''}`;
  const m = txt.match(/([一二三四五六七八九]转)/);
  return m ? m[1] : '三转';
}

function defaultSubmitFillCard(text, toastFn) {
  const topWin = resolveTopWindow();
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'GZ_V6_FILLCARD_SUBMIT', text }, '*');
    }
    const doc = topWin.document;
    const ta = doc && doc.getElementById('send_textarea');
    const btn = doc && doc.getElementById('send_but');
    if (ta) {
      if (String(ta.value || '').trim()) {
        toastFn('酒馆输入框已有文字，未自动覆盖；已为你展开报文预览，可直接复制。', true);
        return false;
      }
      ta.value = text;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
      if (btn) btn.click();
      else ta.focus();
      toastFn('已发送 <填卡> 入世档案，即将按所选配置开局！');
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
  toastFn('已生成 <填卡> 报文，可在下方预览框复制。');
  return false;
}

export function mountCreator({ container, baseUrl = './', onSubmitFillCard = null, onBackToNav = null, embedded = false, skipIntro = false } = {}) {
  if (!container) throw new Error('mountCreator requires container');
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  ensureStylesheetInDoc(base, document);

  const root = el('div', 'gz-v6-root');
  try {
    const savedPal = resolveTopWindow().localStorage.getItem(PALETTE_KEY) || localStorage.getItem(PALETTE_KEY);
    if (savedPal === 'mist-forest' || savedPal === 'porcelain-red') root.setAttribute('data-gz-palette', savedPal);
  } catch (_) {}
  const stageEl = el('div', embedded ? 'gz-cr-stage is-embedded' : 'gz-cr-stage');
  const toastEl = el('div', 'gz-toast');
  let toastTimer = 0;
  function toast(msg, bad = false) {
    toastEl.textContent = String(msg);
    toastEl.className = 'gz-toast is-show' + (bad ? ' is-bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 3200);
  }

  let introTimers = [];
  let profiles = null;
  let stages = FALLBACK_STAGES.slice();
  let previewOpen = false;
  let megaOpen = false;
  let forceShowImmortal = false;
  let kmLibCache = null;
  let deduceMatches = [];
  const pickedCoreGus = new Set();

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
    tianwai: '半个天外之魔（魂穿）',
    school: '血道（前世感悟）、力道',
    appearance: '黑发黑瞳，面容干净沉静，气机内敛',
    note: '',
    life: '蛊师',
    realm: '三转',
    subrealm: '中阶',
    bengu: '春秋蝉（六转·休眠）',
    insights: '血道：宗师；力道：准大师',
    year: '方源约18岁',
    region: '南疆',
    location: '商家城演武场',
    condition: '初入商家城，力道起步',
    stones: '800',
    immortalStones: '0',
    essenceSpring: '',
    materials: [],     // [{ name, qty }]
    goods: [],         // [{ name, desc }]
    immortalEssence: '',
    specialEnergy: '',
    apertureType: '凡人空窍',
    apertureName: '',
    landSpirit: '',
    timeFlow: '',
    nextCalamity: '',
    heavenEarthQi: '',
    apertureSummary: '',
    daoMarks: [],      // [{ dao, count }]
    guHouses: [],      // [{ name, turn, state }]
    production: [],    // [{ name, cycle, state }]
    clones: [],        // [{ name, rank, dao, location, role }]
    wisdomHaloOn: false,
    wisdomHaloStyle: '大贤者',
    wisdomHaloCustom: '',
    goal: '',
    landing: '',
    gus: [],
    kms: [],
    kmCommissions: [], // [{ cores: [...], direction, note }]
  };

  function isImmortalMode() {
    return IMMORTAL_RANKS.has(form.realm) || ['蛊仙', '仙僵', '尊者'].includes(form.life);
  }

  function handleKbPick(cat, item) {
    if (cat === 'kills') {
      const name = cleanLine(item.t);
      if (!name) return;
      if (!form.kms.some((k) => k.name === name)) {
        form.kms.push({
          name, dao: cleanLine(item.tag) || '其他', form: '完整', confirmed: true,
          required: [], effect: cleanLine(item.b).slice(0, 70), cost: '', weakness: '',
        });
        renderGuAndKm();
        refreshPreview();
        toast(`已从杀招库收录：${name}`);
      }
      return;
    }
    const name = cleanLine(item.t);
    if (!name) return;
    const rank = cat === 'immortal' ? guessRankFromTag(item.tag, item.b) : guessRankFromTag(item.tag, item.b);
    form.gus.push({
      name,
      turn: cat === 'immortal' && !IMMORTAL_RANKS.has(rank) ? '六转' : rank,
      dao: cleanLine(item.tag) || (cat === 'fanon' ? '二创' : '其他'),
      state: '活跃',
      storage: isImmortalMode() ? '仙窍' : '空窍',
      source: cat === 'fanon' ? '二创外挂图鉴' : '原著图鉴',
    });
    renderGuAndKm();
    refreshPreview();
    toast(`已加入空窍：${name}`);
  }

  // 知识库直接挂载在同源顶层 SillyTavern 视口（彻底避免在狭小创角框内被遮罩挡住！）
  const kb = createKbModal({ baseUrl: base, useTopWindow: true, onPickItem: handleKbPick });

  function findStage(code) {
    return stages.find((s) => s.code === code) || stages[0];
  }

  function applyStageDefaults(code, forceIdentity = false) {
    if (code === CUSTOM_ERA_CODE) {
      form.stageCode = CUSTOM_ERA_CODE;
      if (!cleanLine(form.year) || /^方源/.test(cleanLine(form.year)) && !/出生前|降世前/.test(cleanLine(form.year))) {
        form.year = '方源出生前 300 年';
      }
      return;
    }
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
      form.realm = st.realm || '三转';
      form.life = st.life || (IMMORTAL_RANKS.has(form.realm) ? '蛊仙' : '蛊师');
      form.subrealm = st.subrealm || (IMMORTAL_RANKS.has(form.realm) ? '初晋蛊仙' : '中阶');
      form.bengu = st.bengu || (sh.bengu ? sh.bengu + '（六转·休眠）' : '春秋蝉');
      const ins = st.insights || {};
      form.insights = Object.entries(ins).map(([k, v]) => `${k}：${v}`).join('；');
      const ap = st.aperture || {};
      form.apertureType = ap.type || (IMMORTAL_RANKS.has(form.realm) ? '中等福地' : '凡人空窍');
      form.apertureName = ap.name || '';
      form.landSpirit = ap.spirit || '';
      form.timeFlow = ap.timeFlow || '';
      form.nextCalamity = ap.calamity || '';
      form.heavenEarthQi = ap.qi || '';
      form.apertureSummary = ap.summary || '';
      form.guHouses = Array.isArray(ap.houses) ? ap.houses.map((h) => ({ name: h.name || '', turn: h.turn || '七转', state: h.state || '完好' })) : [];
      form.production = Array.isArray(ap.production) ? ap.production.map((p) => ({ name: p.name || '', cycle: p.cycle || '稳定', state: p.state || '正常' })) : [];
      form.daoMarks = [];
      form.gus = (st.gus || []).map((g) => ({
        name: g[0] || '', turn: g[1] || '三转', dao: g[2] || '其他', state: g[3] || '活跃',
        storage: IMMORTAL_RANKS.has(form.realm) ? '仙窍' : '空窍', source: '原著本篇',
      }));
      form.kms = (st.kms || []).map((k) => ({
        name: k.name || '', dao: k.dao || '', form: k.form || '完整', confirmed: k.confirmed !== false,
        required: Array.isArray(k.required) ? k.required.slice() : [],
        effect: k.effect || '', cost: k.cost || '', weakness: k.weakness || '',
      }));
      form.goal = st.goal || '';
      pickedCoreGus.clear();
      deduceMatches = [];
    }
  }

  function applyOriginalPreset() {
    form.name = '沈砚';
    form.alias = '';
    form.gender = '男';
    form.age = '十九岁';
    form.origin = '南疆商队遗孤';
    form.identity = '南疆散修';
    form.aptitude = '乙等资质';
    form.constitution = '无特殊体质';
    form.tianwai = '否（五域本地人）';
    form.school = '力道';
    form.appearance = '眉目沉稳，青灰劲装，指节带常年习武老茧';
    form.life = '蛊师';
    form.realm = '二转';
    form.subrealm = '高阶';
    form.bengu = '青铜皮蛊（二转·活跃）';
    form.insights = '力道：普通';
    form.stones = '300';
    form.immortalStones = '0';
    form.immortalEssence = '';
    form.apertureType = '凡人空窍';
    form.apertureSummary = '';
    form.daoMarks = [];
    form.guHouses = [];
    form.production = [];
    form.gus = [
      { name: '青铜皮蛊', turn: '二转', dao: '力道', state: '活跃', storage: '空窍', source: '自拟开局' },
      { name: '白豕蛊', turn: '一转', dao: '力道', state: '活跃', storage: '空窍', source: '自拟开局' },
      { name: '地听肉耳草', turn: '二转', dao: '信道', state: '活跃', storage: '空窍', source: '自拟开局' },
    ];
    form.kms = [];
    form.kmCommissions = [];
    pickedCoreGus.clear();
    deduceMatches = [];
  }

  applyStageDefaults(form.stageCode, true);

  function buildFillCardText() {
    const st = findStage(form.stageCode);
    const imm = isImmortalMode();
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
    add('生命层次', form.life || (imm ? '蛊仙' : '蛊师'));
    add('境界', form.realm); add('小境界', form.subrealm); add('本命蛊', form.bengu);
    if (cleanLine(form.insights)) {
      lines.push('流派境界：');
      form.insights.split(/[；;，,]/).map((x) => x.trim()).filter(Boolean).forEach((seg) => {
        const parts = seg.split(/[：:]/);
        if (parts.length >= 2) add(parts[0].trim(), parts.slice(1).join('：').trim());
        else lines.push('  ' + seg);
      });
    }
    const isCustomEra = form.stageCode === CUSTOM_ERA_CODE || (form.line !== '方源线' && /出生前|降世前|太古|远古|上古|中古|近古|三王时代|前\s*\d+\s*年/.test(cleanLine(form.year)));
    lines.push('剧情阶段：');
    add('当前阶段', isCustomEra ? CUSTOM_ERA_CODE : (st ? st.code : form.stageCode));
    add('当前章节', isCustomEra ? '沙盒自定义纪元' : (st ? st.chapter : ''));
    add('纪年', form.year);
    lines.push('时间地点：');
    add('当前地点', form.location); add('所在区域', form.region); add('场景', form.condition);
    lines.push('窍藏：');
    add('类型', imm ? '仙窍' : '空窍');
    add('品阶', form.apertureType || (imm ? '中等福地' : '凡人空窍'));
    if (imm) {
      add('名称', form.apertureName);
      add('地灵', form.landSpirit);
      add('光阴流速', form.timeFlow);
      add('下次灾劫', form.nextCalamity);
      add('天地二气', form.heavenEarthQi);
    }
    add('概况', form.apertureSummary || (imm ? '自拟仙窍，灵气与时间流速按设定运作' : '凡人空窍'));
    add('真元余量', imm ? '仙窍饱满（无限续航凡蛊）' : '十成（100%）');
    if (imm && cleanLine(form.immortalEssence)) add('仙元储备', form.immortalEssence);
    if (cleanLine(form.specialEnergy)) add('特殊能源', form.specialEnergy);
    if (form.daoMarks.length) {
      lines.push('道痕底蕴：');
      form.daoMarks.forEach((d) => add(d.dao, d.count));
    }
    if (form.guHouses.length) {
      lines.push('仙蛊屋：');
      form.guHouses.forEach((h) => lines.push('  — ' + [h.name, h.turn, h.state].map(cleanLine).filter(Boolean).join('｜')));
    }
    if (form.production.length) {
      lines.push('福地产出：');
      form.production.forEach((p) => lines.push('  — ' + [p.name, p.cycle, p.state].map(cleanLine).filter(Boolean).join('｜')));
    }
    if (form.clones.length) {
      lines.push('分身：');
      form.clones.forEach((cl) => lines.push('  — ' + [cl.name, cl.rank, cl.dao, cl.role, cl.location].map(cleanLine).filter(Boolean).join('｜')));
    }
    lines.push('资源：');
    add('元石', form.stones || '0');
    if (imm && cleanLine(form.immortalStones) && form.immortalStones !== '0') add('仙元石', form.immortalStones);
    if (cleanLine(form.essenceSpring)) add('元泉', form.essenceSpring);
    if (form.materials.length) {
      lines.push('  材料：');
      form.materials.forEach((m) => lines.push('    — ' + cleanLine(m.name) + '：' + (cleanLine(m.qty) || '若干')));
    }
    if (form.goods.length) {
      lines.push('  财货：');
      form.goods.forEach((g) => lines.push('    — ' + cleanLine(g.name) + (cleanLine(g.desc) ? '：' + cleanLine(g.desc) : '')));
    }
    if (form.gus.length) {
      lines.push('持有蛊虫：');
      form.gus.forEach((g) => {
        lines.push('  — ' + [g.name, g.turn, g.dao, g.state || '活跃', g.storage || (imm ? '仙窍' : '空窍'), g.source || '自选'].map(cleanLine).filter(Boolean).join('｜'));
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
    if (form.kmCommissions.length) {
      lines.push('开局杀招推演委托（请 AI 首回合严格按 R2 规则结合下列现有核心蛊现场构筑并写入 MVU /杀招）：');
      form.kmCommissions.forEach((c) => {
        lines.push('  — ' + [`方向：${c.direction}`, `核心蛊：${c.cores.join('、')}`, c.note ? `构想：${c.note}` : ''].filter(Boolean).join('｜'));
      });
    }
    if (form.wisdomHaloOn) {
      lines.push('系统：');
      add('智慧光晕', '启用');
      add('智慧光晕风格', form.wisdomHaloStyle || '大贤者');
      if (form.wisdomHaloStyle === '自定义风格' && cleanLine(form.wisdomHaloCustom)) {
        add('智慧光晕自定义', form.wisdomHaloCustom);
      }
    }
    lines.push('任务：');
    add('当前任务', form.goal);
    add('开局补充', form.landing);
    lines.push('</填卡>');
    return lines.join('\n');
  }

  // ── 第 1 幕：MindMarket 手写落款 SVG ──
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

  // ── 第 2 幕：Porcelain Ridge 向上幕布 + 顶栏（megaVeil 严格留在幕布内 z-index:35 < topAnchor 48！） ──
  const curtain = el('div', 'gz-cr-curtain');
  curtain.style.backgroundImage = `url('${base}assets/creator_bg.jpg')`;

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
      if (id === '方源线') {
        if (form.stageCode === CUSTOM_ERA_CODE) form.stageCode = '05_卷2中·商家城数年';
        applyStageDefaults(form.stageCode, true);
      } else {
        if (form.name === '方源') applyOriginalPreset();
        if (id === '沙盒线') {
          form.stageCode = CUSTOM_ERA_CODE;
          if (!cleanLine(form.year) || (/^方源/.test(cleanLine(form.year)) && !/出生前|降世前/.test(cleanLine(form.year)))) {
            form.year = '方源出生前 300 年';
          }
        }
      }
      rebuildStageOptions();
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
    { title: '创角速查图鉴（点开可直接加蛊入窍）', big: true, items: [['chars', '原著角色志', '597 位 · 查出身与时间线'], ['immortal', '仙蛊图鉴', '242 只六至九转仙蛊'], ['mortal', '凡蛊图鉴', '490 只一至五转凡蛊']] },
    { title: '杀招与外挂参考', big: false, items: [['kills', '杀招配方库', '503 记 · 核对核心蛊'], ['world', '五域设定库', '87 篇 · 查流派与仙窍'], ['fanon', '二创外挂图鉴', '220 项可选蛊与杀招']] },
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
  curtain.appendChild(megaVeil); // 放在 curtain 内部，严格位于 topAnchor(48) 之下！

  // ── 创角双栏内容区 ──
  const scrollWrap = el('div', 'gz-cr-scroll');
  const grid = el('div', 'gz-cr-grid');

  // 左栏：核心身份 + 修为边界 + 六转仙窍自定义
  const leftCol = el('div');
  leftCol.style.display = 'grid';
  leftCol.style.gap = '14px';

  const heroBox = el('div', 'gz-seq-el');
  heroBox.dataset.seq = '1';
  const heroTitle = el('h1', '', '方源线 · 原著节点');
  heroTitle.style.margin = '0 0 6px'; heroTitle.style.fontSize = '26px'; heroTitle.style.fontWeight = '700';
  const heroDesc = el('p', 'gz-sub', '');
  heroDesc.style.margin = '0'; heroDesc.style.fontSize = '12.5px';
  heroBox.appendChild(heroTitle);
  heroBox.appendChild(heroDesc);
  leftCol.appendChild(heroBox);

  const loadNotice = el('div', 'gz-glass-card');
  loadNotice.hidden = true;
  leftCol.appendChild(loadNotice);

  // 左卡 1：完整身份与道途修为
  const formCard = el('section', 'gz-glass-card gz-seq-el');
  formCard.dataset.seq = '2';
  const fGrid = el('div', 'gz-cr-form-grid');
  const inputs = {};

  function populateSelect(sel, options) {
    sel.replaceChildren();
    (options || []).forEach((opt) => {
      const o = document.createElement('option');
      o.value = typeof opt === 'string' ? opt : opt.value;
      o.textContent = typeof opt === 'string' ? opt : opt.label;
      sel.appendChild(o);
    });
  }

  function addField(parentGrid, key, label, { type = 'text', options = null, full = false, required = false, placeholder = '' } = {}) {
    const wrap = el('label', full ? 'gz-cr-field is-full' : 'gz-cr-field');
    const lbl = el('span', 'gz-cr-label');
    lbl.appendChild(document.createTextNode(label));
    if (required) lbl.appendChild(el('em', '', '*'));
    wrap.appendChild(lbl);
    let ctrl;
    if (type === 'select') {
      ctrl = el('select', 'gz-cr-select');
      populateSelect(ctrl, options);
      ctrl.addEventListener('change', () => {
        form[key] = ctrl.value;
        if (key === 'stageCode') {
          applyStageDefaults(ctrl.value, form.line === '方源线');
          syncAllUI();
        } else if (key === 'realm') {
          const imm = IMMORTAL_RANKS.has(ctrl.value);
          form.life = ctrl.value === '九转' ? '尊者' : (imm ? '蛊仙' : (ctrl.value === '凡人' ? '凡人' : '蛊师'));
          form.subrealm = imm ? '初晋蛊仙' : (ctrl.value === '凡人' ? '无' : '初阶');
          if (imm && form.apertureType === '凡人空窍') form.apertureType = '中等福地';
          if (imm && !form.immortalEssence) {
            const essMap = { '六转': '青提仙元 20 颗', '七转': '红枣仙元 20 颗', '八转': '白荔仙元 20 颗', '九转': '黄杏仙元 20 颗' };
            form.immortalEssence = essMap[ctrl.value] || '青提仙元 20 颗';
          }
          syncAllUI();
        } else {
          syncImmortalVisibility();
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
    parentGrid.appendChild(wrap);
    return wrap;
  }

  addField(fGrid, 'stageCode', '开局剧情阶段 / 自定义纪元（自动路由）', { type: 'select', options: stages.map((s) => ({ value: s.code, label: `${s.code}（${s.realm}·${s.subrealm}）` })), full: true, required: true });
  const eraWrap = addField(fGrid, 'year', '开局年份 / 纪年（沙盒与原创线可自主设在方源出生前）', { full: true, placeholder: '例如：方源出生前 300 年 / 三王时代 / 太古时期 / 方源约18岁' });
  const eraPresetBar = el('div', 'gz-cr-chip-list');
  eraPresetBar.style.marginTop = '4px';
  ERA_PRESETS.forEach(([lbl, val]) => {
    const pb = el('button', 'gz-gu-check-pill', lbl);
    pb.type = 'button';
    pb.addEventListener('click', () => {
      if (form.line === '方源线') form.line = '沙盒线';
      form.stageCode = CUSTOM_ERA_CODE;
      form.year = val;
      rebuildStageOptions();
      syncAllUI();
      toast(`已锁定历史纪年：${val}（方源与原著十八阶段自动静默）`);
    });
    eraPresetBar.appendChild(pb);
  });
  eraWrap.appendChild(eraPresetBar);
  addField(fGrid, 'name', '姓名', { required: true, placeholder: '例如：方源 / 沈砚' });
  addField(fGrid, 'alias', '化名 / 称号', { placeholder: '如：黑土、常山阴（选填）' });
  addField(fGrid, 'gender', '性别', { type: 'select', options: GENDERS });
  addField(fGrid, 'age', '年龄', { placeholder: '如：十八岁 / 百余岁' });
  addField(fGrid, 'realm', '修为境界（支持凡人至九转）', { type: 'select', options: RANKS, required: true });
  addField(fGrid, 'subrealm', '小境界 / 灾劫档位', { type: 'select', options: MORTAL_SUBS });
  addField(fGrid, 'life', '生命层次', { type: 'select', options: LIFE_TIERS });
  addField(fGrid, 'aptitude', '资质', { type: 'select', options: APTITUDES });
  addField(fGrid, 'constitution', '特殊体质', { type: 'select', options: CONSTITUTIONS });
  addField(fGrid, 'tianwai', '天外之魔', { type: 'select', options: TIANWAI_OPTS });
  addField(fGrid, 'school', '主修流派', { placeholder: '如：力道、血道、宙道、剑道' });
  addField(fGrid, 'insights', '流派境界', { placeholder: '如：力道：大师；剑道：宗师' });
  addField(fGrid, 'bengu', '本命蛊', { required: true, placeholder: '如：春秋蝉（六转·休眠）' });
  addField(fGrid, 'origin', '出身来历', { placeholder: '家族、宗门、散修背景' });
  addField(fGrid, 'identity', '当前身份', { placeholder: '客卿 / 散修 / 正道蛊仙…' });
  addField(fGrid, 'region', '所在五域', { type: 'select', options: REGIONS });
  addField(fGrid, 'location', '当前落点', { placeholder: '如：商家城演武场 / 狐仙福地' });
  addField(fGrid, 'stones', '起手元石', { placeholder: '如：800' });
  addField(fGrid, 'essenceSpring', '起手元泉（选填）', { placeholder: '如：无 / 家族小型元泉' });
  addField(fGrid, 'specialEnergy', '二创特殊能源（选填）', { full: true, placeholder: '选填：如 定力 88% / 卦元八成 / 体力充沛' });
  addField(fGrid, 'appearance', '外貌特征', { full: true, placeholder: '能在剧情中被观察到的稳定外貌、衣着与气质' });
  addField(fGrid, 'landing', '开局执念 / 补充设定', { type: 'textarea', full: true, placeholder: '可补充性格、开局即时行动或与原著人物的既有关系…' });

  formCard.appendChild(fGrid);

  // ── ✨ 起手资源行囊（凡人/蛊仙通用：材料、仙材、秘方与财货道具） ──
  const resBox = el('div', 'gz-cr-subsec');
  const matHead = el('div', 'gz-cr-label', '起手材料 / 仙材（选填 · 写入 /资源/材料）');
  const matTags = el('div', 'gz-cr-chip-list');
  const matRow = el('div', 'gz-cr-mini-row');
  const matIn = el('input', 'gz-cr-input-rect'); matIn.placeholder = '材料名（如：玄冰晶 / 千年魂木）';
  const matQty = el('input', 'gz-cr-input-rect'); matQty.placeholder = '数量（如：3斤 / 2根）';
  const matAdd = el('button', 'gz-btn is-black', '＋ 加材料'); matAdd.type = 'button';
  matAdd.addEventListener('click', () => {
    const nm = cleanLine(matIn.value);
    if (!nm) { toast('请输入材料或仙材名称', true); return; }
    form.materials.push({ name: nm, qty: cleanLine(matQty.value) || '1份' });
    matIn.value = ''; matQty.value = '';
    renderImmortalLists(); refreshPreview();
  });
  matRow.appendChild(matIn); matRow.appendChild(matQty); matRow.appendChild(matAdd);
  resBox.appendChild(matHead); resBox.appendChild(matTags); resBox.appendChild(matRow);

  const goodsHead = el('div', 'gz-cr-label', '起手财货 / 秘方与道具（选填 · 写入 /资源/财货）');
  const goodsTags = el('div', 'gz-cr-chip-list');
  const goodsRow = el('div', 'gz-cr-mini-row');
  const goodsIn = el('input', 'gz-cr-input-rect'); goodsIn.placeholder = '财货/秘方名（如：血道秘卷 / 商队令牌）';
  const goodsDesc = el('input', 'gz-cr-input-rect'); goodsDesc.placeholder = '简要说明（选填）';
  const goodsAdd = el('button', 'gz-btn is-black', '＋ 加财货'); goodsAdd.type = 'button';
  goodsAdd.addEventListener('click', () => {
    const nm = cleanLine(goodsIn.value);
    if (!nm) { toast('请输入财货或道具名称', true); return; }
    form.goods.push({ name: nm, desc: cleanLine(goodsDesc.value) || '随身持物' });
    goodsIn.value = ''; goodsDesc.value = '';
    renderImmortalLists(); refreshPreview();
  });
  goodsRow.appendChild(goodsIn); goodsRow.appendChild(goodsDesc); goodsRow.appendChild(goodsAdd);
  resBox.appendChild(goodsHead); resBox.appendChild(goodsTags); resBox.appendChild(goodsRow);
  formCard.appendChild(resBox);

  // ── ✨ 六转及以上仙窍自定义面板（凡人期可手动展开预览，六转及以上自动展开！） ──
  const immToggleBar = el('div', 'gz-cr-subsec-head');
  const immToggleLbl = el('strong', '', '仙窍与道痕自定义（六转及以上自动展开）');
  immToggleLbl.style.fontSize = '13px';
  const immToggleBtn = el('button', 'gz-btn', '展开仙窍设置');
  immToggleBtn.type = 'button';
  immToggleBtn.style.minHeight = '28px';
  immToggleBtn.addEventListener('click', () => {
    forceShowImmortal = !forceShowImmortal;
    syncImmortalVisibility();
  });
  immToggleBar.appendChild(immToggleLbl);
  immToggleBar.appendChild(immToggleBtn);
  formCard.appendChild(immToggleBar);

  const immBox = el('div', 'gz-cr-subsec');
  const immGrid = el('div', 'gz-cr-form-grid');
  addField(immGrid, 'apertureName', '福地 / 洞天名号', { placeholder: '如：狐仙福地 / 琅琊福地 / 苍玄洞天' });
  addField(immGrid, 'apertureType', '仙窍 / 福地品阶', { type: 'select', options: APERTURE_TYPES });
  addField(immGrid, 'landSpirit', '地灵 / 天灵', { placeholder: '如：小狐仙·认主活跃 / 暂无地灵' });
  addField(immGrid, 'timeFlow', '光阴流速', { placeholder: '如：1:5 / 1:18 / 1:36' });
  addField(immGrid, 'nextCalamity', '下次灾劫预警', { placeholder: '如：距第二次地灾约 6 个月' });
  addField(immGrid, 'heavenEarthQi', '天地二气状态', { placeholder: '如：充沛稳固 / 略显稀薄' });
  addField(immGrid, 'immortalStones', '起手仙元石', { placeholder: '如：50' });
  addField(immGrid, 'immortalEssence', '仙元储备', { placeholder: '如：青提仙元 20 颗 / 红枣仙元 15 颗' });
  addField(immGrid, 'apertureSummary', '仙窍地貌与概况', { full: true, placeholder: '如：五色山峦环抱，荡魂山立于北麓，地气平稳' });
  immBox.appendChild(immGrid);

  // 道痕增删
  const daoHead = el('div', 'gz-cr-label', '道痕底蕴（影响六转以上仙蛊/杀招增幅）');
  const daoTags = el('div', 'gz-cr-chip-list');
  const daoRow = el('div', 'gz-cr-mini-row');
  const daoIn = el('input', 'gz-cr-input-rect'); daoIn.placeholder = '流派（如：力道 / 剑道）';
  const daoCnt = el('input', 'gz-cr-input-rect'); daoCnt.placeholder = '道痕数（如：3200条）';
  const daoAdd = el('button', 'gz-btn is-black', '＋ 加道痕'); daoAdd.type = 'button';
  daoAdd.addEventListener('click', () => {
    const d = cleanLine(daoIn.value), c = cleanLine(daoCnt.value);
    if (!d || !c) { toast('请填写道痕流派和数量', true); return; }
    form.daoMarks.push({ dao: d, count: c });
    daoIn.value = ''; daoCnt.value = '';
    renderImmortalLists(); refreshPreview();
  });
  daoRow.appendChild(daoIn); daoRow.appendChild(daoCnt); daoRow.appendChild(daoAdd);
  immBox.appendChild(daoHead); immBox.appendChild(daoTags); immBox.appendChild(daoRow);

  // 仙蛊屋增删
  const houseHead = el('div', 'gz-cr-label', '仙蛊屋（选填）');
  const houseTags = el('div', 'gz-cr-chip-list');
  const houseRow = el('div', 'gz-cr-mini-row');
  const houseIn = el('input', 'gz-cr-input-rect'); houseIn.placeholder = '仙蛊屋名（如：近水楼台）';
  const houseRank = el('select', 'gz-cr-select'); populateSelect(houseRank, ['六转', '七转', '八转', '九转']); houseRank.value = '七转';
  const houseAdd = el('button', 'gz-btn is-black', '＋ 加仙蛊屋'); houseAdd.type = 'button';
  houseAdd.addEventListener('click', () => {
    const nm = cleanLine(houseIn.value);
    if (!nm) { toast('请输入仙蛊屋名称', true); return; }
    form.guHouses.push({ name: nm, turn: houseRank.value, state: '完好' });
    houseIn.value = '';
    renderImmortalLists(); refreshPreview();
  });
  houseRow.appendChild(houseIn); houseRow.appendChild(houseRank); houseRow.appendChild(houseAdd);
  immBox.appendChild(houseHead); immBox.appendChild(houseTags); immBox.appendChild(houseRow);

  // 福地资源产出增删
  const prodHead = el('div', 'gz-cr-label', '福地资源点与产出（选填）');
  const prodTags = el('div', 'gz-cr-chip-list');
  const prodRow = el('div', 'gz-cr-mini-row');
  const prodIn = el('input', 'gz-cr-input-rect'); prodIn.placeholder = '资源名（如：胆识蛊 / 龙鱼）';
  const prodCyc = el('input', 'gz-cr-input-rect'); prodCyc.placeholder = '周期/规模（如：月产十块仙元石）';
  const prodAdd = el('button', 'gz-btn is-black', '＋ 加产出'); prodAdd.type = 'button';
  prodAdd.addEventListener('click', () => {
    const nm = cleanLine(prodIn.value);
    if (!nm) { toast('请输入资源点名称', true); return; }
    form.production.push({ name: nm, cycle: cleanLine(prodCyc.value) || '稳定产出', state: '正常' });
    prodIn.value = ''; prodCyc.value = '';
    renderImmortalLists(); refreshPreview();
  });
  prodRow.appendChild(prodIn); prodRow.appendChild(prodCyc); prodRow.appendChild(prodAdd);
  immBox.appendChild(prodHead); immBox.appendChild(prodTags); immBox.appendChild(prodRow);

  // 分身增删（六转以上/方源线后期可选）
  const clHead = el('div', 'gz-cr-label', '开局分身（选填 · 升仙后可自拟或一键添方源分身）');
  const clPresetBar = el('div', 'gz-cr-chip-list');
  [
    ['梦求真', '七转', '梦道', '纯梦求真体分身', '东海'],
    ['气海老祖', '八转', '气道', '东海气道第一散仙', '东海'],
    ['吴帅', '八转', '奴道·龙人', '两天联盟盟主', '东海龙宫'],
    ['何春秋', '七转', '宙道', '光阴宙道分身', '光阴支流'],
    ['战部渡', '七转', '变化道', '兽灾洞天少年', '太古白天'],
    ['房睇长', '七转', '智道', '西漠房家客卿', '西漠'],
  ].forEach(([nm, rk, dao, role, loc]) => {
    const b = el('button', 'gz-gu-check-pill', `＋ ${nm}`); b.type = 'button';
    b.addEventListener('click', () => {
      if (!form.clones.some((x) => x.name === nm)) {
        form.clones.push({ name: nm, rank: rk, dao, role, location: loc });
        renderImmortalLists(); refreshPreview();
        toast(`已添加开局分身：${nm}`);
      }
    });
    clPresetBar.appendChild(b);
  });
  const clTags = el('div', 'gz-cr-chip-list');
  const clRow = el('div', 'gz-cr-mini-row');
  const clNameIn = el('input', 'gz-cr-input-rect'); clNameIn.placeholder = '自拟分身名';
  const clMetaIn = el('input', 'gz-cr-input-rect'); clMetaIn.placeholder = '修为与流派（如：六转剑道）';
  const clAddBtn = el('button', 'gz-btn is-black', '＋ 加分身'); clAddBtn.type = 'button';
  clAddBtn.addEventListener('click', () => {
    const nm = cleanLine(clNameIn.value);
    if (!nm) { toast('请输入分身名称', true); return; }
    form.clones.push({ name: nm, rank: cleanLine(clMetaIn.value) || '六转', dao: '自拟', role: '分魂化身', location: form.region || '仙窍' });
    clNameIn.value = ''; clMetaIn.value = '';
    renderImmortalLists(); refreshPreview();
  });
  clRow.appendChild(clNameIn); clRow.appendChild(clMetaIn); clRow.appendChild(clAddBtn);
  immBox.appendChild(clHead); immBox.appendChild(clPresetBar); immBox.appendChild(clTags); immBox.appendChild(clRow);

  formCard.appendChild(immBox);

  // ── ✨ 开局预设：无限智慧光晕（可选，入局后也能随时在控制面板开关与换风格） ──
  const haloBar = el('div', 'gz-cr-subsec-head');
  const haloLbl = el('strong', '', '无限智慧光晕');
  haloLbl.style.fontSize = '13px';
  const haloToggleBtn = el('button', 'gz-btn', '当前关闭 · 点此开启');
  haloToggleBtn.type = 'button';
  haloToggleBtn.style.minHeight = '28px';
  haloToggleBtn.addEventListener('click', () => {
    form.wisdomHaloOn = !form.wisdomHaloOn;
    syncHaloUI();
    refreshPreview();
  });
  haloBar.appendChild(haloLbl);
  haloBar.appendChild(haloToggleBtn);
  formCard.appendChild(haloBar);

  const haloBox = el('div', 'gz-cr-subsec');
  const haloGrid = el('div', 'gz-cr-form-grid');
  const haloStyleWrap = el('label', 'gz-cr-field');
  haloStyleWrap.appendChild(el('span', 'gz-cr-label', '光晕推演风格'));
  const haloStyleSel = el('select', 'gz-cr-select');
  populateSelect(haloStyleSel, HALO_STYLES);
  haloStyleSel.addEventListener('change', () => {
    form.wisdomHaloStyle = haloStyleSel.value;
    syncHaloUI();
    refreshPreview();
  });
  haloStyleWrap.appendChild(haloStyleSel);
  haloGrid.appendChild(haloStyleWrap);

  const haloCustomWrap = el('label', 'gz-cr-field');
  haloCustomWrap.appendChild(el('span', 'gz-cr-label', '自定义口吻说明（选“自定义风格”生效）'));
  const haloCustomIn = el('input', 'gz-cr-input-rect');
  haloCustomIn.placeholder = '如：冷峻的古籍批注体，每次先判胜率再给三策';
  haloCustomIn.addEventListener('input', () => { form.wisdomHaloCustom = haloCustomIn.value; refreshPreview(); });
  haloCustomWrap.appendChild(haloCustomIn);
  haloGrid.appendChild(haloCustomWrap);
  haloBox.appendChild(haloGrid);
  haloBox.appendChild(el('div', 'gz-sub', '仅在你在正文中主动向智慧光晕提问时输出推演卡片，只依据当前已知情报给出最优解与盲区提示；关闭时 0 Token 消耗。'));
  formCard.appendChild(haloBox);

  function syncHaloUI() {
    haloBox.hidden = !form.wisdomHaloOn;
    haloToggleBtn.textContent = form.wisdomHaloOn ? `已开启 · ${form.wisdomHaloStyle}` : '当前关闭 · 点此开启';
    haloToggleBtn.className = form.wisdomHaloOn ? 'gz-btn is-red' : 'gz-btn';
    haloStyleSel.value = form.wisdomHaloStyle;
    haloCustomIn.value = form.wisdomHaloCustom;
    haloCustomWrap.hidden = form.wisdomHaloStyle !== '自定义风格';
  }
  syncHaloUI();

  leftCol.appendChild(formCard);

  function renderImmortalLists() {
    function drawList(target, arr, fmtFn) {
      target.replaceChildren();
      if (!arr.length) { target.appendChild(el('span', 'gz-sub', '暂未添加')); return; }
      arr.forEach((item, i) => {
        const pill = el('span', 'gz-gu-pill');
        pill.appendChild(document.createTextNode(fmtFn(item)));
        const rm = el('button', '', '×'); rm.type = 'button';
        rm.addEventListener('click', () => { arr.splice(i, 1); renderImmortalLists(); refreshPreview(); });
        pill.appendChild(rm);
        target.appendChild(pill);
      });
    }
    drawList(matTags, form.materials, (m) => `${m.name} · ${m.qty}`);
    drawList(goodsTags, form.goods, (g) => g.desc ? `${g.name}（${g.desc}）` : g.name);
    drawList(daoTags, form.daoMarks, (d) => `${d.dao} · ${d.count}`);
    drawList(houseTags, form.guHouses, (h) => `${h.name}（${h.turn}）`);
    drawList(prodTags, form.production, (p) => `${p.name} · ${p.cycle}`);
    drawList(clTags, form.clones, (c) => `${c.name}（${[c.rank, c.dao].filter(Boolean).join('·')}）`);
  }

  function syncImmortalVisibility() {
    const imm = isImmortalMode();
    const open = imm || forceShowImmortal;
    immBox.hidden = !open;
    immToggleLbl.textContent = imm ? `仙窍与道痕配置（当前 ${form.realm} · 已自动启用）` : '仙窍与道痕自定义（六转及以上自动展开）';
    immToggleBtn.hidden = imm;
    immToggleBtn.textContent = forceShowImmortal ? '收起仙窍设置' : '手动展开仙窍设置';
    const targetSubs = imm ? IMMORTAL_SUBS : MORTAL_SUBS;
    if (inputs.subrealm) {
      const prevVal = form.subrealm;
      populateSelect(inputs.subrealm, targetSubs);
      if (targetSubs.includes(prevVal)) inputs.subrealm.value = prevVal;
      else { form.subrealm = targetSubs[0]; inputs.subrealm.value = form.subrealm; }
    }
  }

  // 右栏：持有蛊虫 + ✨ 根据现有蛊虫推演开局杀招 + 核验与落笔发送
  const rightCol = el('div');
  rightCol.style.display = 'grid';
  rightCol.style.gap = '14px';

  // 右卡 1：持有蛊虫（自由增删 + 知识库直接点加）
  const guCard = el('section', 'gz-glass-card gz-seq-el');
  guCard.dataset.seq = '3';
  const guHead = el('div');
  guHead.style.display = 'flex'; guHead.style.alignItems = 'center'; guHead.style.justifyContent = 'space-between'; guHead.style.gap = '8px'; guHead.style.flexWrap = 'wrap';
  const guTitle = el('strong', '', '持有蛊虫配置');
  const guHeadBtns = el('div'); guHeadBtns.style.display = 'flex'; guHeadBtns.style.gap = '6px';
  const guResetBtn = el('button', 'gz-btn', '恢复本篇默认');
  guResetBtn.type = 'button'; guResetBtn.style.minHeight = '28px'; guResetBtn.style.padding = '2px 10px';
  guResetBtn.addEventListener('click', () => {
    applyStageDefaults(form.stageCode, true);
    syncAllUI();
    toast('已恢复当前阶段原著默认核心蛊配置');
  });
  const guKbBtn = el('button', 'gz-btn', '从图鉴挑选加蛊');
  guKbBtn.type = 'button'; guKbBtn.style.minHeight = '28px'; guKbBtn.style.padding = '2px 10px';
  guKbBtn.addEventListener('click', () => kb.open(isImmortalMode() ? 'immortal' : 'mortal', guKbBtn));
  guHeadBtns.appendChild(guResetBtn);
  guHeadBtns.appendChild(guKbBtn);
  guHead.appendChild(guTitle);
  guHead.appendChild(guHeadBtns);
  guCard.appendChild(guHead);

  const guTags = el('div', 'gz-gu-tags');
  guCard.appendChild(guTags);

  const guAddRow = el('div', 'gz-gu-add-row');
  const guNameIn = el('input', 'gz-cr-input-rect'); guNameIn.placeholder = '输入原著蛊、仙蛊或二创蛊名';
  const guRankSel = el('select', 'gz-cr-select'); populateSelect(guRankSel, RANKS.slice(1)); guRankSel.value = '三转';
  const guStateSel = el('select', 'gz-cr-select'); populateSelect(guStateSel, GU_STATES);
  const guAddBtn = el('button', 'gz-btn is-black', '＋ 加入'); guAddBtn.type = 'button';
  function addGu() {
    const nm = cleanLine(guNameIn.value);
    if (!nm) { toast('请先输入蛊虫名称', true); return; }
    form.gus.push({
      name: nm, turn: guRankSel.value, dao: '自选', state: guStateSel.value,
      storage: isImmortalMode() ? '仙窍' : '空窍', source: '自选添加',
    });
    guNameIn.value = '';
    renderGuAndKm();
    refreshPreview();
    toast(`已加入空窍：${nm}（${guRankSel.value}）`);
  }
  guAddBtn.addEventListener('click', addGu);
  guNameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addGu(); } });
  guAddRow.appendChild(guNameIn); guAddRow.appendChild(guRankSel); guAddRow.appendChild(guStateSel); guAddRow.appendChild(guAddBtn);
  guCard.appendChild(guAddRow);
  rightCol.appendChild(guCard);

  // 右卡 2：✨ 根据现有蛊虫推演开局杀招（智能匹配库 + 勾选现蛊自创/AI现场推演）
  const kmCard = el('section', 'gz-glass-card gz-seq-el');
  kmCard.dataset.seq = '4';
  const kmHead = el('div');
  kmHead.style.display = 'flex'; kmHead.style.alignItems = 'center'; kmHead.style.justifyContent = 'space-between'; kmHead.style.gap = '8px'; kmHead.style.flexWrap = 'wrap';
  const kmTitle = el('strong', '', '开局杀招与据蛊推演');
  const matchBtn = el('button', 'gz-btn is-red', '按现有蛊虫匹配杀招');
  matchBtn.type = 'button'; matchBtn.style.minHeight = '28px'; matchBtn.style.padding = '2px 11px';
  kmHead.appendChild(kmTitle);
  kmHead.appendChild(matchBtn);
  kmCard.appendChild(kmHead);

  const kmList = el('div', 'gz-km-list');
  kmCard.appendChild(kmList);

  // 智能匹配结果区
  const matchWrap = el('div', 'gz-deduce-box');
  matchWrap.hidden = true;
  const matchStatus = el('div', 'gz-sub', '');
  const matchList = el('div', 'gz-deduce-list');
  matchWrap.appendChild(matchStatus);
  matchWrap.appendChild(matchList);
  kmCard.appendChild(matchWrap);

  async function runGuBasedMatch() {
    if (!form.gus.length) { toast('请先在上方添加至少 1 只持有蛊虫', true); return; }
    matchWrap.hidden = false;
    matchStatus.textContent = '正在扫描 503 记原著杀招与 220 项二创外挂配方…';
    matchList.replaceChildren();
    try {
      if (!kmLibCache) {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 8000);
        const [r1, r2] = await Promise.all([
          fetch(base + 'knowledge/killer_moves.json', { signal: ctrl.signal, cache: 'force-cache' }).then((r) => r.json()),
          fetch(base + 'knowledge/fanon.json', { signal: ctrl.signal, cache: 'force-cache' }).then((r) => r.json()).catch(() => []),
        ]);
        clearTimeout(tm);
        const a1 = Array.isArray(r1) ? r1 : (r1.items || []);
        const a2 = (Array.isArray(r2) ? r2 : (r2.items || [])).filter((x) => /杀招/.test(`${x.t} ${x.tag} ${x.b}`));
        kmLibCache = a1.concat(a2);
      }
      const ownedNames = form.gus.map((g) => g.name.replace(/蛊$/, '')).filter((n) => n.length >= 2);
      const scored = [];
      kmLibCache.forEach((it) => {
        const txt = `${it.t || ''} ${it.b || ''} ${(it.k || []).join(' ')}`;
        const hits = form.gus.filter((g) => {
          const stem = g.name.replace(/蛊$/, '');
          return g.name.length >= 2 && (txt.includes(g.name) || (stem.length >= 2 && txt.includes(stem)));
        }).map((g) => g.name);
        if (hits.length) scored.push({ item: it, hits, score: hits.length });
      });
      scored.sort((a, b) => b.score - a.score);
      deduceMatches = scored.slice(0, 10);
      if (!deduceMatches.length) {
        matchStatus.textContent = `未在原著/二创杀招库中直接命中当前 ${ownedNames.length} 只蛊的固定配方；你可在下方勾选核心蛊自创，或委托 AI 开局现场推演！`;
      } else {
        matchStatus.textContent = `根据空窍现有蛊虫命中 ${scored.length} 记相关杀招（展示前 ${deduceMatches.length} 记），点击即可直接收录：`;
        deduceMatches.forEach(({ item, hits }) => {
          const row = el('div', 'gz-deduce-row');
          const info = el('div');
          info.appendChild(el('strong', '', item.t));
          info.appendChild(el('div', 'gz-sub', `命中持有蛊：${hits.join('、')} · ${cleanLine(item.b).slice(0, 42)}…`));
          const addB = el('button', 'gz-btn is-black', '＋ 收录');
          addB.type = 'button'; addB.style.minHeight = '26px'; addB.style.padding = '2px 10px';
          addB.addEventListener('click', () => {
            if (!form.kms.some((k) => k.name === item.t)) {
              form.kms.push({
                name: item.t, dao: item.tag || '推演', form: hits.length >= 2 ? '完整' : '残方',
                confirmed: true, required: hits, effect: cleanLine(item.b).slice(0, 70), cost: '', weakness: '',
              });
              renderGuAndKm(); refreshPreview();
              toast(`已收录杀招：${item.t}`);
            }
          });
          row.appendChild(info); row.appendChild(addB);
          matchList.appendChild(row);
        });
      }
    } catch (_) {
      matchStatus.textContent = '远程杀招库拉取超时，可直接使用下方「勾选现蛊自创 / 委托 AI 开局推演」。';
    }
  }
  matchBtn.addEventListener('click', runGuBasedMatch);

  // 勾选现蛊自创 / 委托 AI 首回合现场推演
  const deduceBox = el('div', 'gz-cr-subsec');
  deduceBox.appendChild(el('div', 'gz-cr-label', '勾选空窍现有蛊虫，自创杀招或委托 AI 开局现场推演：'));
  const pickGuStrip = el('div', 'gz-cr-chip-list');
  deduceBox.appendChild(pickGuStrip);

  const customKmRow = el('div', 'gz-cr-mini-row');
  const kmNameIn = el('input', 'gz-cr-input-rect'); kmNameIn.placeholder = '自拟杀招名（委托AI推演可留空）';
  const kmDirSel = el('select', 'gz-cr-select'); populateSelect(kmDirSel, KM_DIRS);
  const kmFormSel = el('select', 'gz-cr-select'); populateSelect(kmFormSel, ['完整', '残方']);
  customKmRow.appendChild(kmNameIn); customKmRow.appendChild(kmDirSel); customKmRow.appendChild(kmFormSel);
  deduceBox.appendChild(customKmRow);

  const kmEffIn = el('input', 'gz-cr-input-rect'); kmEffIn.placeholder = '构想效果或破绽（选填，如：借冰雪与力道爆发近身重击）';
  deduceBox.appendChild(kmEffIn);

  const kmActRow = el('div'); kmActRow.style.display = 'flex'; kmActRow.style.gap = '8px'; kmActRow.style.flexWrap = 'wrap';
  const btnAddCustomKm = el('button', 'gz-btn is-black', '＋ 收录自创杀招');
  btnAddCustomKm.type = 'button'; btnAddCustomKm.style.minHeight = '30px';
  btnAddCustomKm.addEventListener('click', () => {
    const nm = cleanLine(kmNameIn.value);
    const cores = Array.from(pickedCoreGus);
    if (!nm) { toast('自创杀招请先填写招式名称（不想起名可点右侧「委托 AI 推演」）', true); return; }
    if (!cores.length) { toast('请先勾选至少 1 只现有蛊虫作为核心蛊', true); return; }
    form.kms.push({
      name: nm, dao: kmDirSel.value, form: kmFormSel.value, confirmed: true,
      required: cores, effect: cleanLine(kmEffIn.value) || `${kmDirSel.value}向杀招`, cost: '按转数消耗真元/仙元', weakness: '',
    });
    kmNameIn.value = ''; kmEffIn.value = '';
    renderGuAndKm(); refreshPreview();
    toast(`已收录自创杀招：${nm}`);
  });

  const btnCommissionAi = el('button', 'gz-btn is-red', '✨ 委托 AI 开局据所选蛊推演');
  btnCommissionAi.type = 'button'; btnCommissionAi.style.minHeight = '30px';
  btnCommissionAi.addEventListener('click', () => {
    const cores = Array.from(pickedCoreGus);
    if (!cores.length) { toast('请先点击勾选 1~4 只空窍现有蛊虫', true); return; }
    form.kmCommissions.push({
      cores, direction: kmDirSel.value, note: cleanLine(kmNameIn.value || kmEffIn.value),
    });
    kmNameIn.value = ''; kmEffIn.value = '';
    renderGuAndKm(); refreshPreview();
    toast('已加入开局 AI 杀招推演委托（首回合自动按 R2 构筑并写入 MVU）');
  });
  kmActRow.appendChild(btnAddCustomKm);
  kmActRow.appendChild(btnCommissionAi);
  deduceBox.appendChild(kmActRow);
  kmCard.appendChild(deduceBox);
  rightCol.appendChild(kmCard);

  // 右卡 3：校验与落笔入世
  const actCard = el('section', 'gz-glass-card gz-seq-el');
  actCard.dataset.seq = '5';
  const checkNote = el('div', 'gz-sub', '');
  const btnRow = el('div'); btnRow.style.display = 'flex'; btnRow.style.gap = '8px'; btnRow.style.flexWrap = 'wrap';
  const prevToggleBtn = el('button', 'gz-btn', '查看 <填卡> 报文'); prevToggleBtn.type = 'button';
  const copyBtn = el('button', 'gz-btn', '复制报文'); copyBtn.type = 'button';
  const submitBtn = el('button', 'gz-btn is-red', '落笔入世 · 发送建档 ›'); submitBtn.type = 'button'; submitBtn.style.marginLeft = 'auto';
  const previewBox = el('textarea', 'gz-cr-preview'); previewBox.readOnly = true; previewBox.hidden = true;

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
      previewOpen = true; previewBox.hidden = false; previewBox.value = txt; previewBox.select();
      toast('已选中报文，请按 Ctrl+C 复制');
    }
  });
  submitBtn.addEventListener('click', () => {
    const missing = [];
    if (!cleanLine(form.name)) missing.push('姓名');
    if (!cleanLine(form.realm)) missing.push('修为境界');
    if (!cleanLine(form.bengu)) missing.push('本命蛊');
    if (missing.length) { toast('请先补全必填项：' + missing.join('、'), true); return; }
    const txt = buildFillCardText();
    if (typeof onSubmitFillCard === 'function') onSubmitFillCard(txt);
    else {
      const ok = defaultSubmitFillCard(txt, toast);
      if (!ok) { previewOpen = true; previewBox.hidden = false; previewBox.value = txt; }
    }
  });
  btnRow.appendChild(prevToggleBtn); btnRow.appendChild(copyBtn); btnRow.appendChild(submitBtn);
  actCard.appendChild(checkNote); actCard.appendChild(btnRow); actCard.appendChild(previewBox);
  rightCol.appendChild(actCard);

  grid.appendChild(leftCol);
  grid.appendChild(rightCol);
  scrollWrap.appendChild(grid);
  curtain.appendChild(scrollWrap);

  stageEl.appendChild(sigStage);
  stageEl.appendChild(curtain);
  stageEl.appendChild(skipBtn);
  root.appendChild(stageEl);
  root.appendChild(toastEl);
  container.replaceChildren(root);

  function renderGuAndKm() {
    guTitle.textContent = `持有蛊虫配置（${form.gus.length} 只 · 可自由增删）`;
    guResetBtn.hidden = form.line !== '方源线';
    guTags.replaceChildren();
    pickGuStrip.replaceChildren();

    const validNames = new Set(form.gus.map((g) => g.name));
    Array.from(pickedCoreGus).forEach((n) => { if (!validNames.has(n)) pickedCoreGus.delete(n); });

    if (!form.gus.length) {
      guTags.appendChild(el('span', 'gz-sub', '当前空窍尚无蛊虫，请在下方输入或点「从图鉴挑选加蛊」。'));
      pickGuStrip.appendChild(el('span', 'gz-sub', '先添加蛊虫后再勾选推演'));
    } else {
      form.gus.forEach((g, idx) => {
        const pill = el('span', 'gz-gu-pill');
        pill.appendChild(document.createTextNode(g.name));
        pill.appendChild(el('small', '', `${g.turn}${g.state && g.state !== '活跃' ? '·' + g.state : ''}`));
        const rm = el('button', '', '×'); rm.type = 'button'; rm.title = `移出 ${g.name}`;
        rm.addEventListener('click', () => { form.gus.splice(idx, 1); renderGuAndKm(); refreshPreview(); });
        pill.appendChild(rm);
        guTags.appendChild(pill);

        const cp = el('button', 'gz-gu-check-pill' + (pickedCoreGus.has(g.name) ? ' is-picked' : ''), (pickedCoreGus.has(g.name) ? '✓ ' : '') + g.name);
        cp.type = 'button';
        cp.addEventListener('click', () => {
          if (pickedCoreGus.has(g.name)) pickedCoreGus.delete(g.name);
          else pickedCoreGus.add(g.name);
          renderGuAndKm();
        });
        pickGuStrip.appendChild(cp);
      });
    }

    const totalKm = form.kms.length + form.kmCommissions.length;
    kmTitle.textContent = `开局杀招与据蛊推演（${form.kms.length} 记 + ${form.kmCommissions.length} 委托）`;
    kmList.replaceChildren();
    if (!totalKm) {
      kmList.appendChild(el('div', 'gz-sub', '尚未登记杀招；可点右上角「按现有蛊虫匹配杀招」或在下方勾选现蛊自创 / 委托 AI 推演。'));
    } else {
      form.kms.forEach((k, idx) => {
        const row = el('div', 'gz-km-row');
        const left = el('div');
        left.appendChild(el('strong', '', k.name));
        left.appendChild(el('span', 'gz-sub', ' · 核心：' + ((k.required || []).join('、') || k.dao || '见描述')));
        const right = el('div'); right.style.display = 'flex'; right.style.alignItems = 'center'; right.style.gap = '6px';
        right.appendChild(el('span', k.confirmed ? 'gz-pill-tag' : 'gz-pill-tag is-dormant', k.confirmed ? '核心已核' : '待核验'));
        const del = el('button', 'gz-btn', '删'); del.type = 'button'; del.style.minHeight = '24px'; del.style.padding = '1px 8px'; del.style.fontSize = '11px';
        del.addEventListener('click', () => { form.kms.splice(idx, 1); renderGuAndKm(); refreshPreview(); });
        right.appendChild(del);
        row.appendChild(left); row.appendChild(right);
        kmList.appendChild(row);
      });
      form.kmCommissions.forEach((c, idx) => {
        const row = el('div', 'gz-km-row');
        const left = el('div');
        left.appendChild(el('strong', '', `AI 开局推演委托（${c.direction}）`));
        left.appendChild(el('span', 'gz-sub', ` · 核蛊：${c.cores.join('、')}${c.note ? ' · ' + c.note : ''}`));
        const right = el('div'); right.style.display = 'flex'; right.style.alignItems = 'center'; right.style.gap = '6px';
        right.appendChild(el('span', 'gz-pill-tag is-red', '首回合推演'));
        const del = el('button', 'gz-btn', '删'); del.type = 'button'; del.style.minHeight = '24px'; del.style.padding = '1px 8px'; del.style.fontSize = '11px';
        del.addEventListener('click', () => { form.kmCommissions.splice(idx, 1); renderGuAndKm(); refreshPreview(); });
        right.appendChild(del);
        row.appendChild(left); row.appendChild(right);
        kmList.appendChild(row);
      });
    }
  }

  function refreshPreview() {
    const missing = [];
    if (!cleanLine(form.name)) missing.push('姓名');
    if (!cleanLine(form.realm)) missing.push('修为境界');
    if (!cleanLine(form.bengu)) missing.push('本命蛊');
    const apTag = isImmortalMode() ? ` · ${form.apertureType}` : '';
    checkNote.textContent = missing.length
      ? `待补全必填项：${missing.join('、')}`
      : `已就绪 · ${form.line} · ${form.realm}${apTag} · ${form.gus.length} 蛊 / ${form.kms.length} 招`;
    if (previewOpen) previewBox.value = buildFillCardText();
  }

  function rebuildStageOptions() {
    const sel = inputs.stageCode;
    if (!sel) return;
    const opts = stages.map((s) => ({ value: s.code, label: `${s.code}（${s.realm}${s.subrealm ? '·' + s.subrealm : ''}）` }));
    if (form.line !== '方源线') {
      opts.unshift({ value: CUSTOM_ERA_CODE, label: '00_沙盒自定义纪元（自由设定方源出生前 / 独立年代）' });
    }
    populateSelect(sel, opts);
    sel.value = opts.some((o) => o.value === form.stageCode) ? form.stageCode : opts[0].value;
  }

  function syncAllUI() {
    const rMeta = ROUTES.find(([id]) => id === form.line) || ROUTES[0];
    heroTitle.textContent = rMeta[1];
    heroDesc.textContent = rMeta[2];
    routeBtns.forEach((b, id) => b.classList.toggle('is-active', id === form.line));
    eraPresetBar.hidden = form.line === '方源线';
    if (inputs.constitution && form.constitution && !Array.from(inputs.constitution.options).some((o) => o.value === form.constitution)) {
      const opt = document.createElement('option');
      opt.value = form.constitution;
      opt.textContent = form.constitution;
      inputs.constitution.appendChild(opt);
    }
    syncImmortalVisibility();
    syncHaloUI();
    Object.entries(inputs).forEach(([k, ctrl]) => {
      if (form[k] !== undefined && ctrl.value !== String(form[k])) ctrl.value = String(form[k]);
    });
    renderImmortalLists();
    renderGuAndKm();
    refreshPreview();
  }

  function clearIntroTimers() { introTimers.forEach(clearTimeout); introTimers = []; }
  function finishIntroInstant() {
    clearIntroTimers();
    sigStroke.classList.add('is-drawn'); sigDot.classList.add('is-drawn'); sigLbl.classList.add('is-drawn');
    stageEl.classList.add('is-curtain-up', 'is-ready');
  }
  function playIntro() {
    clearIntroTimers();
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (skipIntro || reduced) { finishIntroInstant(); return; }
    stageEl.classList.remove('is-curtain-up', 'is-ready');
    sigStroke.classList.remove('is-drawn'); sigDot.classList.remove('is-drawn'); sigLbl.classList.remove('is-drawn');
    void sigStroke.getBoundingClientRect();
    sigStroke.classList.add('is-drawn'); sigDot.classList.add('is-drawn'); sigLbl.classList.add('is-drawn');
    introTimers.push(setTimeout(() => stageEl.classList.add('is-curtain-up'), 720));
    introTimers.push(setTimeout(() => stageEl.classList.add('is-ready'), 1180));
  }

  skipBtn.addEventListener('click', finishIntroInstant);
  replayBtn.addEventListener('click', () => { skipIntro = false; playIntro(); });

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
    } catch (_) {
      loadNotice.replaceChildren();
      loadNotice.appendChild(el('strong', '', '十八阶段原著配置拉取超时，已使用精简离线预设'));
      loadNotice.appendChild(el('span', 'gz-sub', '你仍可自由定制一至九转开局、仙窍、蛊虫与杀招推演并发送 <填卡>。'));
      const retry = el('button', 'gz-btn', '重试拉取 18 阶段预设');
      retry.type = 'button'; retry.style.justifySelf = 'start';
      retry.addEventListener('click', loadProfiles);
      loadNotice.appendChild(retry);
      loadNotice.hidden = false;
    }
  }

  syncAllUI();
  playIntro();
  loadProfiles();

  function onKeydown(e) { if (e.key === 'Escape') { setMega(false); kb.close(); } }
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
