/**
 * 《蛊真人 V7.1.0》宝黄天 · 换皮小手机模块 (lib/treasure-heaven.mjs)
 *
 * [Refactoring UI Workflow B Constraint Brief]
 * - Primary content: Active stall list (逛宝光) / live bargaining chat (神念砍价) / sell & wanted form (挂摊求购) / API & receipts (设置)
 * - Secondary content: Seller divine-sense handle, treasure-light height bar, current wallet balance (仙元石 / 元石)
 * - Tertiary content: Tax note, privacy notice, timestamps
 * - Single primary action per view: 「神念议价」 (market) / 「发送神念」 + 「确认成交 · 天灵交割」 (bargain) / 「挂出宝光」 (sell) / 「保存并测试」 (config)
 * - Tokens: Cool silver-white porcelain (--gz-canvas #eaeef1, --gz-canvas-hi #f4f7f9, --gz-ink #111318),
 *   Treasure-Light Gold (--gz-gold-deep #8a5a00 on #ffffff = 5.93:1 / on #fff8e6 = 5.59:1), Signal Red (--gz-red #e01e2b).
 * - Host safety: Native <dialog>.showModal() + visualViewport/getBoundingClientRect pixel calibration;
 *   ZERO innerHTML / scrollIntoView / nested backdrop-filter; API keys stay ONLY in browser localStorage.
 */
import { resolveTopWindow, ensureStylesheetInDoc } from './kb-modal.mjs';
import { readMvuSnapshot, mutateMvuStatData } from './mvu-bridge.mjs';

const API_STORAGE_KEY = 'gzr-v7:bht-api';
const LOG_STORAGE_KEY = 'gzr-v7:bht-log:';
const CHAT_STORAGE_KEY = 'gzr-v7:bht-chats:';

const CAT_LIST = [
  ['all', '全部宝光'],
  ['gu', '批量凡蛊'],
  ['material', '仙材奇物'],
  ['rare', '道具与秘方'],
  ['feed', '喂养食料'],
  ['beast', '荒兽与养殖'],
];

// 原创线 / 沙盒线专属：宝黄天 · 大千世界（唯有玩家可接入；交易对象为对应 ACG 世界原著角色，严禁蛊界本土持有或产出）
const MULTIVERSE_STALLS = [
  {
    id: 'mv-infinity-gauntlet',
    cat: 'multiverse',
    barterOnly: true,
    origin: '漫威 MCU',
    name: '无限手套·矮人王乌鲁锻造胚体',
    rank: '大千奇物·法则容器（空槽）',
    powerTier: '等价八转准法则档（需嵌高转仙材/晶石）',
    dao: '诸天器道',
    price: 0,
    currency: '仙元石',
    barterWant: '七转以上稀世仙材、仙蛊屋残件，或异界绝无仅有的珍奇蛊虫/寿蛊',
    light: '诸天宝光八丈二尺',
    lightPct: 96,
    seller: '收藏家·坦利亚·蒂万',
    persona: '虚无之地偏执狂热的宇宙收藏家，优雅浮夸却极其精明，对蛊界独一无二的活体蛊虫、寿蛊与荒兽标本毫无抵抗力。',
    desc: '矮人王艾崔以乌鲁神金打造的法则承载手套（未镶宝石），落入蛊界可借高阶仙材或道痕晶石嵌合增幅杀招（凡体强催易遭反噬）。',
    mode: 'buy',
  },
  {
    id: 'mv-time-stone',
    cat: 'multiverse',
    barterOnly: true,
    origin: '漫威 MCU',
    name: '时间宝石·阿戈摩托之眼（封存态）',
    rank: '大千奇物·异界时间法则结晶',
    powerTier: '等价八转准法则档（局部时间机制）',
    dao: '宙道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '高转宙道仙材、寿蛊、宙道仙蛊方，或能助其护卫多元宇宙的奇异秘法',
    light: '诸天宝光九丈',
    lightPct: 99,
    seller: '奇异博士·史蒂芬·斯特兰奇',
    persona: '冷静傲气、逻辑缜密的至尊法师，对时间法则代价极度警惕，绝不草率交易，唯有真正关乎时间/寿元或顶级秘法的筹码才能打动他。',
    desc: '翠绿异界时间奇石，可局部回溯或加速小范围物象时间；落入蛊界受光阴长河本界法则约束，强行逆转重大因果必遭天意反扑。',
    mode: 'buy',
  },
  {
    id: 'mv-sharingan',
    cat: 'multiverse',
    barterOnly: true,
    origin: '火影忍者',
    name: '永恒万花筒写轮眼（秘药封存一对）',
    rank: '大千血继·瞳术奇物',
    powerTier: '等价六转仙级档（魂/幻洞察机制）',
    dao: '魂道/幻道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '大宗胆识蛊、魂道/智道高转仙材，或能强军延寿的蛊界奇宝',
    light: '诸天宝光七丈四尺',
    lightPct: 92,
    seller: '志村团藏',
    persona: '阴鸷算计、老辣顽固的木叶根部首领，满口暗处筹谋与实力置换，极其觊觎能壮大魂魄、控制人心或延续寿元的蛊界奇蛊。',
    desc: '脱离失明反噬的异界双瞳，擅高速洞察破绽、精神幻术与护体虚影；移植须配齐蛊界疗伤/变化道手段兼容肉身。',
    mode: 'buy',
  },
  {
    id: 'mv-rinnegan',
    cat: 'multiverse',
    barterOnly: true,
    origin: '火影忍者',
    name: '轮回眼（秘液封存单只）',
    rank: '大千仙人眼·六道瞳术奇物',
    powerTier: '等价七转仙级档（斥引/摄魂机制）',
    dao: '魂道/律道/力道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '七转以上魂道/宇道仙材、寿蛊，或能撬动生死与空间法则的顶级蛊界奇珍',
    light: '诸天宝光八丈八尺',
    lightPct: 98,
    seller: '宇智波带土',
    persona: '戴着旋涡面具的冷峻幕后操盘手，言语讥讽淡漠、洞察人心，只对真正触及生死、灵魂或空间本质的顶级蛊界宝物有兴趣。',
    desc: '蕴含斥引、摄魂与傀儡操控威能的紫纹仙人眼（单只亦耗费庞大仙元与魂魄负荷），凡蛊师强行移植极易被其反噬崩魂。',
    mode: 'buy',
  },
  {
    id: 'mv-hashirama-cells',
    cat: 'multiverse',
    barterOnly: true,
    origin: '火影忍者',
    name: '初代火影·柱间细胞原液（三管）',
    rank: '大千生物奇材·木道生机精华',
    powerTier: '等价六转仙级档（木道生机增幅）',
    dao: '木道/变化道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '寿蛊、血道/魂道/变化道奇蛊，或能助其钻研永生不老的异界仙材与秘方',
    light: '诸天宝光六丈八尺',
    lightPct: 88,
    seller: '大蛇丸',
    persona: '语调嘶哑戏谑、痴迷真理与永生的木叶三忍叛忍，对蛊界的寿蛊、夺舍法门、魂道仙材与奇异血肉蛊虫兴趣爆棚。',
    desc: '生机磅礴到近乎侵蚀宿主的异界活性细胞，可大幅提升肉身自愈与木道亲和；若意志或道痕压制不住，反有肉身木化之险。',
    mode: 'buy',
  },
  {
    id: 'mv-senzu-beans',
    cat: 'multiverse',
    barterOnly: true,
    origin: '七龙珠',
    name: '加林塔·仙豆一布袋（七粒）',
    rank: '大千灵药·瞬愈奇果',
    powerTier: '等价五转凡级消耗品（7次瞬愈外伤）',
    dao: '食道/木道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '陈年灵酒、福地珍果灵鱼、疗伤奇蛊，或六转木道/食道仙材交换',
    light: '诸天宝光五丈九尺',
    lightPct: 84,
    seller: '加林仙人',
    persona: '盘坐高塔、惫懒精明的白猫仙人，爱品异界奇酒美食与灵植种苗，谈得投机爽快，绝不被漫天画大饼忽悠。',
    desc: '嚼服一粒即可瞬息愈合重创外伤并回满体能气力（不直接补充蛊界真元与仙元，对重度道痕伤效用递减）。',
    mode: 'buy',
  },
  {
    id: 'mv-goro-fruit',
    cat: 'multiverse',
    barterOnly: true,
    origin: '海贼王',
    name: '响雷果实·自然系恶魔果实',
    rank: '大千奇果·雷电元素化本源',
    powerTier: '等价七转仙级档（雷道攻防/元素化）',
    dao: '雷道/变化道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '高转雷道/奴道仙材、仙道杀招玉简、毛民工坊或等价军火级批量奇蛊',
    light: '诸天宝光七丈六尺',
    lightPct: 93,
    seller: '堂吉诃德·多弗朗明哥',
    persona: '狂笑张扬、嗜利狠辣的地下世界中介「Joker」，把交易当成生意博弈，擅长抬价施压，极看重能扩充势力的批量战力与稀缺珍宝。',
    desc: '吞服后可令身躯化雷疾行并操控雷霆（相当于天生带一层雷道变化底蕴），但沾染深海海楼石/强水道禁制会浑身脱力。',
    mode: 'buy',
  },
  {
    id: 'mv-hogyoku-zanpakuto',
    cat: 'multiverse',
    barterOnly: true,
    origin: '死神 BLEACH',
    name: '斩魄刀浅打·微末崩玉残片',
    rank: '大千魂器·炼魂演化奇物',
    powerTier: '等价七转仙级档（随魂魄成长）',
    dao: '魂道/剑道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '九幽冥魂晶、魂道/炼道仙材、胆识蛊，或蛊界独有的魂魄修行心得',
    light: '诸天宝光七丈九尺',
    lightPct: 95,
    seller: '浦原喜助',
    persona: '戴绿白渔夫帽、笑眯眯摇折扇的奸商天才科学家，嘴上装糊涂实则算计极深，对蛊界炼蛊体系和魂道材料充满研究欲。',
    desc: '可随宿主魂魄底蕴孕养成形的异界灵魂兵刃，嵌有一丝未觉醒崩玉残屑，与蛊界魂道、剑道修行相得益彰。',
    mode: 'buy',
  },
  {
    id: 'mv-enkidu-chain',
    cat: 'multiverse',
    barterOnly: true,
    origin: 'Fate / 型月',
    name: '天之锁·巴比伦残链（三丈）',
    rank: '大千宝具残片·律禁拘束奇物',
    powerTier: '等价八转准法则档（对高道痕增压拘束）',
    dao: '律道/禁道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '七转以上稀世奇珍、绝品仙酒、古仙阵基或配得上王之财宝的绝世藏品',
    light: '诸天宝光八丈一尺',
    lightPct: 95,
    seller: '吉尔伽美什',
    persona: '高傲霸道、口称「杂修」的乌鲁克英雄王，对凡俗破烂嗤之以鼻，唯有真正罕见华美或令他感到愉悦的蛊界至宝才肯赏赐交换。',
    desc: '专克高阶存在与道痕浓郁之敌的异界金色锁链，敌方修为道痕越盛、束缚越紧（催动耗费仙元极巨）。',
    mode: 'buy',
  },
  {
    id: 'mv-philosopher-stone',
    cat: 'multiverse',
    barterOnly: true,
    origin: '钢之炼金术师',
    name: '贤者之石·完整绯红结晶',
    rank: '大千炼道奇物·等价交换增幅核',
    powerTier: '等价七转仙级一次性炼道燃料',
    dao: '炼道/魂道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '毛民炼蛊工坊、高转炼道仙材、残缺仙蛊方，或触及天地法则的秘录',
    light: '诸天宝光七丈二尺',
    lightPct: 91,
    seller: '烧瓶中的小人（父亲大人）',
    persona: '冷漠俯瞰众生、痴迷吞噬真理的古老炼金造物，把一切视作等价交换与实验筹码，对蛊界「大道碎片即仙蛊」的概念极感兴趣。',
    desc: '凝结海量魂质而成的绯红奇石，可在炼蛊、合炼或修补道痕时作为一次性高阶替代燃料，大幅抬升成蛊胜算。',
    mode: 'buy',
  },
  {
    id: 'mv-playful-cloud',
    cat: 'multiverse',
    barterOnly: true,
    origin: '咒术回战',
    name: '特级咒具·游云（赤红三节棍）',
    rank: '大千兵刃·纯力道增幅奇具',
    powerTier: '等价六转仙级档（纯肉身力道倍增）',
    dao: '力道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '太古荒兽心头精血、极品力道仙材，或够硬通货能直接变现的高阶奇宝',
    light: '诸天宝光六丈三尺',
    lightPct: 86,
    seller: '伏黑甚尔',
    persona: '懒散凶悍、一切向实利看齐的术师杀手，嫌麻烦不爱听废话，只要拿出够格的狠货或能帮他轻松变现的高阶奇宝当场拍板。',
    desc: '不附杂术、纯以持有者肉身蛮力倍增杀伤的三节棍，与力道蛊师或天与暴君流派天然绝配。',
    mode: 'buy',
  },
  {
    id: 'mv-master-ball',
    cat: 'multiverse',
    barterOnly: true,
    origin: '宝可梦',
    name: '西尔佛秘造·大师球（空球一枚）',
    rank: '大千奴道奇具·收兽胶囊',
    powerTier: '等价六转仙级一次性奴道机制',
    dao: '奴道/宇道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '上古荒兽蛋、奴道仙材、御兽仙道杀招玉简，或奇异太古荒兽标本',
    light: '诸天宝光七丈',
    lightPct: 90,
    seller: '坂木',
    persona: '沉稳霸道、深不可测的火箭队首领，只对能掌控强大生物、扩张地下帝国的稀世荒兽与奴道手段感兴趣。',
    desc: '一次性异界捕兽奇球，掷出可强行收摄并驯化一头无主荒兽（对上古/太古荒兽须先重创削弱，防其挣碎球体）。',
    mode: 'buy',
  },
  {
    id: 'mv-shikon-jewel',
    cat: 'multiverse',
    barterOnly: true,
    origin: '犬夜叉',
    name: '四魂之玉（完整净光态）',
    rank: '大千魂珠·妖灵增幅奇珍',
    powerTier: '等价六转仙级档（魂道温养增幅）',
    dao: '魂道/光道相类',
    price: 0,
    currency: '仙元石',
    barterWant: '六转魂道/血道/变化道仙材、胆识蛊大宗货，或能强化分身傀儡的秘法',
    light: '诸天宝光六丈六尺',
    lightPct: 87,
    seller: '奈落',
    persona: '阴冷诡谲、多疑狡诈的半妖大反派，极擅试探弱点与反手压价，对蛊界分魂分身法门与魂道奇珍尤为垂涎。',
    desc: '蕴含四魂灵力的异界明珠，佩戴可温养魂魄并增幅战力，但心怀魔念者久持易遭玉内执念反噬污染。',
    mode: 'buy',
  },
];

function isMultiverseEnabled(sd) {
  const route = String((sd && sd.线路) || '').trim();
  return !/方源/.test(route);
}

const CURATED_STALLS = [
  // ── 批量凡蛊与奇蛊 ──
  {
    id: 'bht-dan-shi',
    cat: 'gu',
    name: '胆识蛊（批量三十只）',
    rank: '二转·魂道奇蛊',
    dao: '魂道',
    guType: '凡蛊',
    price: 16,
    currency: '仙元石',
    light: '宝光三丈八尺',
    lightPct: 76,
    seller: '中洲某仙·狐影神念',
    persona: '精明笃定、不急出手，深知胆识蛊乃天下独门壮魂硬通货，最多松口一两块仙元石或换魂道/奴道罕见仙材。',
    desc: '荡魂山独产奇蛊，捏碎即壮大魂魄、无任何副作用，远胜市面寻常魂道灵药。',
    mode: 'buy',
  },
  {
    id: 'bht-qinang-bulk',
    cat: 'gu',
    name: '气囊蛊（大宗批发两千只）',
    rank: '一至二转·气道封装凡蛊',
    dao: '气道',
    guType: '凡蛊',
    price: 4,
    currency: '仙元石',
    light: '宝光一丈一尺',
    lightPct: 30,
    seller: '东海货栈·浮云神念',
    persona: '常年走量的批发商，最喜大单长客，爽快成交可多送两百只零头。',
    desc: '宝黄天最抢手的封装凡蛊，专用来封存胆识蛊或易散奇珍，大宗贸易刚需。',
    mode: 'buy',
  },
  {
    id: 'bht-mortal-pack',
    cat: 'gu',
    name: '五转力道与侦察凡蛊套装（十二只）',
    rank: '四至五转精炼凡蛊',
    dao: '力道',
    guType: '凡蛊',
    price: 3,
    currency: '仙元石',
    light: '宝光九尺',
    lightPct: 26,
    seller: '炼道散人·百炉神念',
    persona: '批发货商，卖的是成套省事，多买能抹零，也可以用五万元石折算。',
    desc: '内含五转全套辅助凡蛊（含防侦察、增幅与续航凡蛊），适合蛊仙构筑仙道杀招补足凡蛊辅阵。',
    mode: 'buy',
  },
  {
    id: 'bht-refine-mortal-box',
    cat: 'gu',
    name: '炼道与布阵辅助凡蛊整箱（三百只）',
    rank: '二至四转·炼道/阵道辅蛊',
    dao: '炼道',
    guType: '凡蛊',
    price: 5,
    currency: '仙元石',
    light: '宝光一丈三尺',
    lightPct: 34,
    seller: '中洲炼坊·炭火神念',
    persona: '行家脾气，货真价实少废话，按流派打包卖，熟客肯让一成。',
    desc: '配齐控火、冰炭、提纯、定阵等常用炼阵辅蛊，开炉炼蛊或布设复合仙阵省去数月搜罗。',
    mode: 'buy',
  },
  {
    id: 'bht-soul-enslave-bulk',
    cat: 'gu',
    name: '魂道与奴道御兽凡蛊群（一百五十只）',
    rank: '三至五转·奴魂成套凡蛊',
    dao: '奴道',
    guType: '凡蛊',
    price: 4,
    currency: '仙元石',
    light: '宝光一丈二尺',
    lightPct: 32,
    seller: '北原驭兽·苍狼神念',
    persona: '粗声直气，常卖战利品，现金给足痛快放货。',
    desc: '含各阶驭兽、壮魂、分念凡蛊成群打包，适合快速拉起兽群防线或补齐杀招辅蛊。',
    mode: 'buy',
  },
  {
    id: 'bht-info-star-bulk',
    cat: 'gu',
    name: '星念与信道传讯凡蛊群（五百只）',
    rank: '二至四转·智道/信道凡蛊',
    dao: '智道',
    guType: '凡蛊',
    price: 3,
    currency: '仙元石',
    light: '宝光八尺',
    lightPct: 24,
    seller: '西漠驿馆·飞鸿神念',
    persona: '擅长做消息与散货生意，能用常见凡材或星道小料抵价。',
    desc: '大批量星念蛊与传信凡蛊，推演杀招、连通五域线人或维持商贸神念极顺手。',
    mode: 'buy',
  },

  // ── 仙材奇物 ──
  {
    id: 'bht-xuan-bing',
    cat: 'material',
    name: '太古玄冰髓（三斤）',
    rank: '六转冰雪道仙材',
    dao: '冰雪道',
    price: 19,
    currency: '仙元石',
    light: '宝光四丈二尺',
    lightPct: 82,
    seller: '北原冰原·寒锋神念',
    persona: '性情冷硬话少，对冰雪道仙材颇自傲，但若对方拿出火道/力道仙材抵价则愿意多谈。',
    desc: '凝结万年极寒道痕的六转仙材，可用于炼制冰雪道仙蛊，亦可作为寒系仙蛊上等食料。',
    mode: 'buy',
  },
  {
    id: 'bht-qing-tian-tu',
    cat: 'material',
    name: '太古青天云土（十方）',
    rank: '七转云道/土道仙材',
    dao: '云道',
    price: 38,
    currency: '仙元石',
    light: '宝光六丈一尺',
    lightPct: 92,
    seller: '中洲云巅·鹤鸣神念',
    persona: '老成持重的大派蛊仙马甲，最看重奇珍以物易物，纯用仙元石不太爱让步。',
    desc: '移栽入仙窍即可自生云雾灵田、滋养仙草与禽类荒兽，七转蛊仙抢手硬货。',
    mode: 'buy',
  },
  {
    id: 'bht-xingxie-stone',
    cat: 'material',
    name: '太古星屑神石（八块）',
    rank: '六转星道/智道仙材',
    dao: '星道',
    price: 15,
    currency: '仙元石',
    light: '宝光三丈一尺',
    lightPct: 68,
    seller: '星海游仙·天枢神念',
    persona: '爱讲行情的老派星道蛊仙，对智道/星道同行颇有好感，聊得投机愿让两三块仙元石。',
    desc: '采自太古黑天碎片，蕴含精纯星道道痕，可用于炼制星念/星光仙蛊或布设智道推演大阵。',
    mode: 'buy',
  },
  {
    id: 'bht-youming-soul',
    cat: 'material',
    name: '九幽冥魂晶（五枚）',
    rank: '六转魂道仙材',
    dao: '魂道',
    price: 22,
    currency: '仙元石',
    light: '宝光四丈五尺',
    lightPct: 84,
    seller: '南疆鬼谷·幽烛神念',
    persona: '阴郁精算，不问来路只认现石或魂道秘方，小刀能谈。',
    desc: '生于古战场阴脉深处的精纯魂道仙材，炼制魂道仙蛊或修补魂魄重创皆有奇效。',
    mode: 'buy',
  },
  {
    id: 'bht-blood-wood',
    cat: 'material',
    name: '万年血沉神木（两截）',
    rank: '七转血道/木道仙材',
    dao: '血道',
    price: 26,
    currency: '仙元石',
    light: '宝光五丈一尺',
    lightPct: 88,
    seller: '匿迹魔仙·赤棘神念',
    persona: '警觉狡猾，见风使舵，担心被人顺藤摸瓜，愿略降价求快脱手。',
    desc: '浸染荒兽真血万载而成的七转仙材，木血双道兼备，炼蛊布阵均极罕见。',
    mode: 'buy',
  },
  {
    id: 'bht-time-sand',
    cat: 'material',
    name: '宙道光阴砂（三两）',
    rank: '七转宙道仙材',
    dao: '宙道',
    price: 31,
    currency: '仙元石',
    light: '宝光五丈六尺',
    lightPct: 90,
    seller: '东海暗流·沙漏神念',
    persona: '老辣沉稳，知道宙道仙材稀缺，更倾向拿宙道或宇道秘方/奇材互换。',
    desc: '光阴支流河床冲刷沉积的七转宙道仙材，专用于炼制宙道仙蛊或调整仙窍时间大阵。',
    mode: 'buy',
  },

  // ── 珍贵道具、秘方、传承与工坊 ──
  {
    id: 'bht-imm-recipe-force',
    cat: 'rare',
    name: '残缺仙蛊方拓本·六转力道',
    rank: '珍贵秘方（完整度八成）',
    dao: '力道',
    price: 28,
    currency: '仙元石',
    light: '宝光五丈',
    lightPct: 86,
    seller: '秘藏倒爷·残卷神念',
    persona: '嘴甜爱吹嘘古传承，实际心里有底价，点破残缺处可狠砍两三成。',
    desc: '附前代力道蛊仙三次开炉推演笔记，仅缺两味辅材比例待补，极适合智道/炼道推演成方。',
    mode: 'buy',
  },
  {
    id: 'bht-kill-scroll-water',
    cat: 'rare',
    name: '仙道杀招传承玉简·沧澜护身诀',
    rank: '六转仙道杀招传承',
    dao: '水道',
    price: 34,
    currency: '仙元石',
    light: '宝光五丈七尺',
    lightPct: 91,
    seller: '东海散修·听涛神念',
    persona: '急着凑仙元石备劫，愿接受以仙材抵半价，但拒绝贱卖绝学。',
    desc: '东海水道散仙秘传防御杀招，详载核心配比、凡蛊衔接与两处改良破绽提示。',
    mode: 'buy',
  },
  {
    id: 'bht-guhouse-part',
    cat: 'rare',
    name: '六转仙蛊屋残角·青玉飞楼阵基',
    rank: '稀世道具·仙蛊屋构件',
    dao: '阵道',
    price: 48,
    currency: '仙元石',
    light: '宝光七丈',
    lightPct: 95,
    seller: '古域探宝·断檐神念',
    persona: '惜售挑客，深知仙蛊屋残件有价无市，非大额现石或高转仙材不动心。',
    desc: '古战遗迹抢出的残破仙蛊屋阵基，自带数百道阵道道痕框架，可省去数十年搭建雏形之功。',
    mode: 'buy',
  },
  {
    id: 'bht-hairymen-workshop',
    cat: 'rare',
    name: '毛民炼蛊工坊（精锐奴隶三十名）',
    rank: '福地经营·异人炼蛊匠队',
    dao: '炼道',
    price: 42,
    currency: '仙元石',
    light: '宝光六丈四尺',
    lightPct: 93,
    seller: '异人商团·铁砧神念',
    persona: '老牌奴隶贩子，懂行价也爱搭售炼蛊凡材，大单可让三五块仙元石。',
    desc: '自带炼蛊天赋的毛民熟手三十名（含三位炼蛊大师），接入福地即可批量代炼一至四转凡蛊。',
    mode: 'buy',
  },
  {
    id: 'bht-spirit-spring',
    cat: 'rare',
    name: '福地移栽·小型元泉母眼',
    rank: '稀世福地根基道具',
    dao: '天地灵脉',
    price: 25,
    currency: '仙元石',
    light: '宝光四丈九尺',
    lightPct: 85,
    seller: '南疆地脉·移山神念',
    persona: '稳重实在，交割时需买家自备土道稳固手段，愿意给老客抹个零。',
    desc: '完整剥离的小型元泉母眼，植入福地后可常年涌出元石、滋养凡蛊与异人部落。',
    mode: 'buy',
  },
  {
    id: 'bht-lifespan-gu',
    cat: 'rare',
    name: '十年寿蛊（天道奇珍 · 极稀缺）',
    rank: '天地奇蛊·增寿无弊',
    dao: '天道',
    price: 95,
    currency: '仙元石',
    light: '宝光冲天九丈',
    lightPct: 99,
    seller: '神秘古仙·白发神念',
    persona: '极度高冷惜售，寻常仙元石很难打动，更看重高转仙材、稀有仙蛊方或以物易物。',
    desc: '直接增添十年阳寿且不冲突任何道痕，宝黄天偶现即遭各大势力疯抢的硬通奇珍。',
    mode: 'buy',
  },

  // ── 喂养食料 ──
  {
    id: 'bht-qiushui-feed',
    cat: 'feed',
    name: '秋水仙露与百花灵蜜箱',
    rank: '六转通用仙蛊食料',
    dao: '食道',
    price: 9,
    currency: '仙元石',
    light: '宝光一丈九尺',
    lightPct: 44,
    seller: '南疆木道·药庐神念',
    persona: '薄利多销的福地农场主，最欢迎长期老客，谈得好可附赠两坛凡蛊灵酒。',
    desc: '内含六转秋水仙露、百年百花灵蜜与月兰花精，适合木道、光道、水道等流派蛊虫定期喂养。',
    mode: 'buy',
  },
  {
    id: 'bht-blood-feed',
    cat: 'feed',
    name: '太古荒兽心头精血（五坛）',
    rank: '六转血/力/兽道食料',
    dao: '力道',
    price: 11,
    currency: '仙元石',
    light: '宝光二丈三尺',
    lightPct: 52,
    seller: '北原猎荒·铁骑神念',
    persona: '粗犷豪爽的北原猎手，刚从太丘猎杀荒兽归来，嫌占仙窍地方，砍价干脆利落。',
    desc: '刚抽离的荒兽精血，道痕充沛未散，专供力道、血道、变化道、奴道仙蛊与凶猛凡蛊饱食。',
    mode: 'buy',
  },
  {
    id: 'bht-star-soul-feed',
    cat: 'feed',
    name: '白莲巨蚕蛊群与暗星海带箱',
    rank: '六转魂道/星道仙食',
    dao: '魂道',
    price: 13,
    currency: '仙元石',
    light: '宝光二丈八尺',
    lightPct: 58,
    seller: '中洲海市·星蚕神念',
    persona: '专供魂道、星道仙蛊食料的常驻商号，支持按份拆卖或签季度长单。',
    desc: '一箱配齐白莲巨蚕蛊与暗星海带，专供净魂、星芽、星痕等魂星两道仙蛊饱餐。',
    mode: 'buy',
  },

  // ── 荒兽与福地养殖 ──
  {
    id: 'bht-long-yu',
    cat: 'beast',
    name: '铜皮龙鱼苗群（三百尾）',
    rank: '水道·福地养殖资源',
    dao: '水道',
    price: 12,
    currency: '仙元石',
    light: '宝光二丈五尺',
    lightPct: 54,
    seller: '东海散仙·潮汐神念',
    persona: '爽快但爱抬价的东海老仙，急需周转仙元石应付下次地灾，诚心砍价能让利二至三成。',
    desc: '繁衍极快的水道高产鱼群，投入福地江海可稳定产出仙元石贸易货源。',
    mode: 'buy',
  },
  {
    id: 'bht-nian-shou',
    cat: 'beast',
    name: '上古年兽（锁魂捕获态）',
    rank: '七转宙道荒兽',
    dao: '宙道',
    price: 55,
    currency: '仙元石',
    light: '宝光七丈四尺',
    lightPct: 96,
    seller: '光阴钓客·匿迹神念',
    persona: '神秘谨慎的宙道散修，只认实价或宙道仙材交换，警惕任何打听身份的话头。',
    desc: '自光阴长河支流钓获的上古年兽，战力堪比七转蛊仙，投入仙窍可大幅滋生宙道道痕（需备足年蛊喂养）。',
    mode: 'buy',
  },
  {
    id: 'bht-rockmen-tribe',
    cat: 'beast',
    name: '地底石人部落（五百口）',
    rank: '土道·异人采矿部落',
    dao: '土道',
    price: 14,
    currency: '仙元石',
    light: '宝光二丈九尺',
    lightPct: 60,
    seller: '南疆矿主·岩心神念',
    persona: '精明守信，卖的是成建制石人，带幼崽与老族长，易在福地落地生根。',
    desc: '善掘地脉矿产、能耐严酷环境，安置进福地即可持续开采元石与土金两道矿材。',
    mode: 'buy',
  },
  {
    id: 'bht-eagle-eggs',
    cat: 'beast',
    name: '铁冠鹰雏与荒兽蛋（一窝六枚）',
    rank: '六转力/风道荒兽种苗',
    dao: '风道',
    price: 18,
    currency: '仙元石',
    light: '宝光三丈六尺',
    lightPct: 74,
    seller: '北原驯禽·长空神念',
    persona: '自傲养禽手艺，愿意附赠一份铁冠鹰饲育诀换个爽快价。',
    desc: '品相完好的荒兽禽蛋与刚破壳雏鹰，成年可御空护窍、镇压寻常地灾兽潮。',
    mode: 'buy',
  },
];

function present(v) { return v !== undefined && v !== null && v !== ''; }
function cleanLine(v) { return String(v ?? '').replace(/\r?\n+/g, ' ').trim(); }
function records(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [];
  return Object.keys(obj).filter((k) => k !== '$meta').map((key) => ({ key, value: obj[key] }));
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

function defaultApiConfig() {
  return {
    apiMode: 'custom', // 'custom' | 'tavern' | 'offline'
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.75,
  };
}

function loadApiConfig(topWin) {
  try {
    const raw = topWin.localStorage.getItem(API_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...defaultApiConfig(), ...(parsed && typeof parsed === 'object' ? parsed : {}) };
    }
  } catch (_) {}
  return defaultApiConfig();
}

function saveApiConfig(topWin, cfg) {
  try {
    topWin.localStorage.setItem(API_STORAGE_KEY, JSON.stringify({
      apiMode: cfg.apiMode || 'custom',
      baseUrl: cleanLine(cfg.baseUrl),
      apiKey: String(cfg.apiKey || '').trim(),
      model: cleanLine(cfg.model),
      temperature: Number(cfg.temperature) || 0.75,
    }));
    return true;
  } catch (_) {
    return false;
  }
}

function hasTavernGenerateRaw(topWin) {
  return Boolean(
    (topWin && topWin.TavernHelper && typeof topWin.TavernHelper.generateRaw === 'function') ||
    (typeof window !== 'undefined' && window.TavernHelper && typeof window.TavernHelper.generateRaw === 'function') ||
    (topWin && typeof topWin.generateRaw === 'function') ||
    (typeof window !== 'undefined' && typeof window.generateRaw === 'function')
  );
}

export function stripModelThink(rawText) {
  let s = String(rawText || '');
  s = s.replace(/<(think|thought|reasoning)>[\s\S]*?<\/\1>/gi, '');
  // 若思考块被截断未闭合：保留它之前的正文（若正文在标签后则剥去标签壳便于报错诊断）
  const openIdx = s.search(/<(think|thought|reasoning)>/i);
  if (openIdx >= 0) {
    const before = s.slice(0, openIdx).trim();
    s = before || s.replace(/<\/?(think|thought|reasoning)>/gi, '');
  }
  return s.trim();
}

function tryParseJsonCandidate(str) {
  const s = String(str || '').trim();
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch (_) {}
  try {
    const fixed = s.replace(/,\s*([\]}])/g, '$1');
    return JSON.parse(fixed);
  } catch (_) {}
  return null;
}

function unwrapStallArray(parsed, allowSingleObject = false) {
  if (!parsed) return null;
  if (Array.isArray(parsed)) return parsed;
  if (typeof parsed === 'object') {
    const keys = ['stalls', 'items', 'data', 'list', 'results', 'goods', '摊位'];
    for (const k of keys) {
      if (Array.isArray(parsed[k])) return parsed[k];
    }
    for (const v of Object.values(parsed)) {
      if (Array.isArray(v) && v.some((x) => x && typeof x === 'object' && !Array.isArray(x))) {
        return v;
      }
    }
    if (allowSingleObject && (parsed.name || parsed.title || parsed.商品)) return [parsed];
  }
  return null;
}

function extractBalancedSegments(text, openCh, closeCh) {
  const segs = [];
  let inStr = false;
  let esc = false;
  let depth = 0;
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === openCh) {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === closeCh && depth > 0) {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        segs.push(text.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return segs;
}

function rescueTruncatedStallObjects(text) {
  const hits = [];
  const starts = [];
  let inStr = false;
  let esc = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') {
      starts.push(i);
    } else if (ch === '}' && starts.length > 0) {
      const s = starts.pop();
      const obj = tryParseJsonCandidate(text.slice(s, i + 1));
      if (obj && typeof obj === 'object' && !Array.isArray(obj) && (obj.name || obj.title || obj.商品)) {
        hits.push({ start: s, end: i, obj });
      }
    }
  }
  // 按起始位置排序并跳过被外层摊位包含的嵌套子对象，避免重复入列
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  let lastEnd = -1;
  for (const h of hits) {
    if (h.start <= lastEnd) continue;
    out.push(h.obj);
    lastEnd = h.end;
  }
  return out;
}

export function parseStallArrayFromRaw(rawText) {
  const stripped = stripModelThink(rawText);
  const candidates = [];
  const fenceRe = /```(?:json)?\s*([\s\S]*?)```/gi;
  let fm;
  while ((fm = fenceRe.exec(stripped)) !== null) {
    if (fm[1] && fm[1].trim()) candidates.push(fm[1].trim());
  }
  const unfenced = stripped.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
  if (unfenced) candidates.push(unfenced);

  for (const cand of candidates) {
    const direct = unwrapStallArray(tryParseJsonCandidate(cand), true);
    if (direct) {
      const valid = direct.filter((x) => x && typeof x === 'object' && !Array.isArray(x));
      if (valid.length) return { stalls: valid, rescued: false };
    }
    for (const seg of extractBalancedSegments(cand, '[', ']')) {
      const sliced = unwrapStallArray(tryParseJsonCandidate(seg), false);
      if (sliced) {
        const valid = sliced.filter((x) => x && typeof x === 'object' && !Array.isArray(x));
        if (valid.length) return { stalls: valid, rescued: false };
      }
    }
    for (const seg of extractBalancedSegments(cand, '{', '}')) {
      const wrapped = unwrapStallArray(tryParseJsonCandidate(seg), false);
      if (wrapped) {
        const valid = wrapped.filter((x) => x && typeof x === 'object' && !Array.isArray(x));
        if (valid.length) return { stalls: valid, rescued: false };
      }
    }
  }

  // 若回复在末尾被截断但前面已有完整闭合的摊位对象（含外层 {"stalls":[... 被截断的情况），逐个抢救出来
  const rescued = rescueTruncatedStallObjects(unfenced || stripped);
  if (rescued.length) return { stalls: rescued, rescued: true };

  const snippet = cleanLine(unfenced || rawText).slice(0, 80) || '空返回';
  throw new Error(`模型未返回有效 JSON 摊位数组（返回片段：${snippet}）`);
}

async function callTreasureLlm(topWin, cfg, messages, opts = {}) {
  // 离线预览测试钩子（仅在 harness.html 注入时生效）
  if (topWin && typeof topWin.__GZ_V7_MOCK_BHT_LLM__ === 'function') {
    return await topWin.__GZ_V7_MOCK_BHT_LLM__(messages, cfg, opts);
  }

  const maxTokens = Math.max(64, Math.round(Number(opts.maxTokens) || 1024));
  const timeoutMs = Math.max(5000, Math.round(Number(opts.timeoutMs) || 45000));

  if (cfg.apiMode === 'custom') {
    const urlBase = cleanLine(cfg.baseUrl).replace(/\/+$/, '');
    const key = String(cfg.apiKey || '').trim();
    const model = cleanLine(cfg.model);
    if (!urlBase || !key || !model) {
      throw new Error('独立 API 尚未填全（请先到「设置」页填写接口地址、API Key 和模型名，或切为「复用酒馆当前 API」）。');
    }
    const endpoint = /\/chat\/completions$/i.test(urlBase) ? urlBase : `${urlBase}/chat/completions`;
    const ctrl = new AbortController();
    const timer = topWin.setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await topWin.fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: Number(cfg.temperature) || 0.75,
          max_tokens: maxTokens,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`API 返回 HTTP ${res.status}${errTxt ? '：' + errTxt.slice(0, 120) : ''}`);
      }
      const json = await res.json();
      const msgObj = json && json.choices && json.choices[0] && json.choices[0].message;
      let content = msgObj && msgObj.content;
      if (Array.isArray(content)) {
        content = content.map((p) => (typeof p === 'string' ? p : (p && p.text) || '')).join('');
      }
      if (!content || !String(content).trim()) {
        if (msgObj && msgObj.reasoning_content) {
          throw new Error('模型仅输出思考过程便触发长度上限，未输出正式内容；建议重试或更换非思考模型。');
        }
        throw new Error('接口返回内容为空，请检查模型名是否受支持。');
      }
      return String(content).trim();
    } catch (err) {
      if (err && err.name === 'AbortError') throw new Error(`宝黄天独立 API 响应超时（${Math.round(timeoutMs / 1000)} 秒），请检查网络或中转地址。`);
      const msg = String(err && err.message || err);
      if (/Failed to fetch|NetworkError|CORS/i.test(msg)) {
        throw new Error('浏览器直连该 API 被跨域（CORS）或网络拦截。建议改用支持 CORS 的中转接口，或直接切换为「复用酒馆当前 API（零跨域）」。');
      }
      throw err;
    } finally {
      topWin.clearTimeout(timer);
    }
  }

  if (cfg.apiMode === 'tavern') {
    const genRaw = (topWin && topWin.TavernHelper && typeof topWin.TavernHelper.generateRaw === 'function' && topWin.TavernHelper.generateRaw)
      || (typeof window !== 'undefined' && window.TavernHelper && typeof window.TavernHelper.generateRaw === 'function' && window.TavernHelper.generateRaw)
      || (topWin && typeof topWin.generateRaw === 'function' && topWin.generateRaw)
      || (typeof window !== 'undefined' && typeof window.generateRaw === 'function' && window.generateRaw)
      || null;
    if (!genRaw) {
      throw new Error('当前环境未检测到 TavernHelper.generateRaw；请配置「独立 OpenAI 兼容 API」或切为「离线集市模式」。');
    }
    const out = await genRaw({
      ordered_prompts: messages,
      should_stream: false,
    });
    const text = typeof out === 'string' ? out : (out && (out.text || out.content || out.message)) || '';
    if (!text) throw new Error('酒馆 API 返回为空，请检查当前连接。');
    return String(text).trim();
  }

  return null; // offline mode handled by local fallback
}

function parseOfferTag(replyText) {
  const raw = stripModelThink(replyText);
  const m = raw.match(/\[\[OFFER:(\d+(?:\.\d+)?)\|(仙元石|元石)\|(议价中|已谈妥|崩盘)\]\]/);
  const clean = raw.replace(/\[\[OFFER:[^\]]*\]\]/g, '').trim();
  if (!m) return { clean, offer: null };
  return {
    clean,
    offer: {
      price: Math.max(0, Math.round(Number(m[1]))),
      currency: m[2],
      status: m[3],
    },
  };
}

// 原著明确无需外购常规食料的特殊仙蛊（自饮光阴长河河水 / 食自家仙元 / 特殊供养）
const SELF_FED_GU_RULES = [
  { re: /春秋蝉/, reason: '自饮光阴长河河水恢复，无需外购食料' },
  { re: /似水流年|年蛊|日蛊|月蛊/, reason: '自行汲取光阴长河河水，无需外购食料' },
  { re: /定仙游/, reason: '食自家青提仙元（一颗管六年），无需外购食料' },
  { re: /智慧蛊/, reason: '以寿蛊为食，非寻常食料摊可购' },
];

// 原著明确记载食料的代表性蛊虫
const CANON_FEED_MATCHERS = [
  { re: /净魂/, feed: '白莲巨蚕蛊（万只批量装）', price: 12, desc: '净魂仙蛊原著专属食料，一万只白莲巨蚕蛊打包封装，入窍即食。' },
  { re: /卜卦龟背/, feed: '古墨海藻（六转仙材）', price: 11, desc: '漆黑如墨的六转深海仙藻，专供卜卦龟背仙蛊喂养。' },
  { re: /浪迹天涯/, feed: '幽冥水母与深海闪电鳗（套组）', price: 13, desc: '东海深渊捕捞的幽冥水母与闪电鳗，浪迹天涯仙蛊专属口粮。' },
  { re: /星痕/, feed: '刺脊星龙鱼群（星道仙食）', price: 10, desc: '蕴含精纯星道道痕的刺脊星龙鱼，专供星痕仙蛊定期进食。' },
  { re: /星芽/, feed: '暗星海带（六转星道食料）', price: 9, desc: '采自星海暗礁的暗星海带，星芽仙蛊上佳食料。' },
  { re: /追念/, feed: '亮睛花（智道仙食）', price: 9, desc: '花蕊生辉的六转智道灵花，专供追念仙蛊饱食。' },
  { re: /天机/, feed: '高转锦绣云（天道仙材）', price: 24, desc: '太古白天奇云凝结的稀缺仙材，供高转天机仙蛊喂养。' },
  { re: /招灾/, feed: '荒兽骨架血髓（六转运道食料）', price: 12, desc: '荒兽遗骨提炼的浓稠血髓，适配招灾仙蛊喂养线索。' },
  { re: /拔山/, feed: '太古山岳石精（力/土道仙食）', price: 11, desc: '采自古老名山根脉的厚重石精，专供拔山等巨力仙蛊饱食。' },
  { re: /月光|小光/, feed: '上品月兰花瓣（百斤装）', price: 1, desc: '新鲜封存的月兰花瓣大包装，供月光系凡蛊长期喂养。' },
  { re: /酒虫/, feed: '陈年四味灵酒（十坛）', price: 1, desc: '酸甜苦辣四味俱全的陈年佳酿，专喂各阶酒虫。' },
];

function buildFeedPlan(sd) {
  const gus = records(sd && sd.持有蛊虫);
  if (!gus.length) return { recs: [], selfFedNotes: [] };
  const recs = [];
  const selfFedNotes = [];
  const seen = new Set();
  gus.forEach((g) => {
    const val = (g.value && typeof g.value === 'object') ? g.value : {};
    const rank = String(val.转数 || '');
    const dao = String(val.道系 || val.流派 || '通用');
    const cost = String(val.代价 || val.能力 || '');
    const isImm = /[六七八九]转/.test(rank) || /仙蛊/.test(String(val.类型 || ''));

    // 1. 优先排除原著中自己喝光阴河水 / 食自家仙元 / 无需外购食料的蛊虫
    const selfRule = SELF_FED_GU_RULES.find((r) => r.re.test(g.key));
    if (selfRule) {
      selfFedNotes.push(`${g.key}（${selfRule.reason}）`);
      return;
    }

    let feedName = '';
    let customPrice = 0;
    let customDesc = '';

    const canonHit = CANON_FEED_MATCHERS.find((m) => m.re.test(g.key));
    if (canonHit) {
      feedName = canonHit.feed;
      customPrice = canonHit.price;
      customDesc = canonHit.desc;
    } else if (/喂食([^，。；\n]{2,12})/.test(cost)) {
      feedName = cost.match(/喂食([^，。；\n]{2,12})/)[1].trim();
    } else if (/冰|雪/.test(dao + g.key)) {
      feedName = isImm ? '太古万年寒冰晶' : '寒玉冰髓';
    } else if (/力|血|骨/.test(dao + g.key)) {
      feedName = isImm ? '荒兽心头精血（特选）' : '猛兽鲜血与筋骨粉';
    } else if (/魂/.test(dao + g.key)) {
      feedName = isImm ? '千年幽魂晶核' : '凝魂香木';
    } else if (/星|智/.test(dao + g.key)) {
      feedName = isImm ? '星辉玉露与灵念草' : '星光粉尘包';
    } else if (isImm) {
      feedName = `${dao}${rank || '六转'}专属食料包（供${g.key}）`;
    } else {
      return;
    }
    if (seen.has(feedName)) return;
    seen.add(feedName);
    const price = customPrice || (isImm ? (/[七八九]转/.test(rank) ? 14 : 8) : 1);
    recs.push({
      id: 'feed-rec-' + recs.length + '-' + g.key,
      cat: 'feed',
      name: feedName,
      rank: isImm ? `${rank || '六转'}·定向喂养食料` : '凡蛊定向食料',
      dao,
      price,
      currency: '仙元石',
      light: isImm ? '宝光二丈一尺' : '宝光六尺',
      lightPct: isImm ? 48 : 22,
      seller: '食道货栈·百味神念',
      persona: '专做仙蛊食料生意的精明货商，深知蛊仙喂蛊耽误不得，小刀可让一两成，量大更优惠。',
      desc: customDesc || `根据你空窍现持「${g.key}（${rank || '—'}·${dao}）」匹配的喂养食料，拍下即由宝黄天灵直交入窍。`,
      mode: 'buy',
      matchedGu: g.key,
    });
  });
  return { recs: recs.slice(0, 4), selfFedNotes };
}

function offlineSellerReply(stall, userText, currentPrice) {
  const txt = String(userText || '');
  const isSell = stall.mode === 'sell';
  if (stall.barterOnly) {
    if (/成交|换了|一言为定|就按此|交割|同意/.test(txt)) {
      return {
        clean: `「${stall.seller}隔着诸天裂隙回应：『交易成立。我已将「${stall.name}」投入大千世界宝黄天交割通道，这东西在你们蛊界绝无第二份——点下方确认交割，把我要的蛊界奇珍送过来吧。』」`,
        offer: { price: currentPrice, currency: stall.currency, status: '已谈妥' },
      };
    }
    if (/验|兼容|道痕|反噬|真假|宝光/.test(txt)) {
      return {
        clean: `「${stall.seller}笑道：『${stall.light}经大千宝黄天验过真伪，绝非赝品。这是我们「${stall.origin || '异界'}」才有的东西，你们蛊界土著根本不可能有。说说看，你拿什么蛊界奇珍来跟我换？${stall.barterWant ? '（我最想要：' + stall.barterWant + '）' : ''}』」`,
        offer: { price: currentPrice, currency: stall.currency, status: '议价中' },
      };
    }
    if (/仙材|胆识|寿蛊|仙蛊|福地|特产|材料|蛊|换/.test(txt)) {
      const tip = currentPrice > 0 ? Math.max(0, currentPrice - 2) : 0;
      return {
        clean: tip > 0
          ? `「${stall.seller}端详着你亮出的蛊界宝物：『有意思，你们世界的东西倒真稀奇……再搭 ${tip} 块仙元石作跨界渡光耗损，这件「${stall.name}」便归你了。』」`
          : `「${stall.seller}颇为满意：『你们蛊界的这桩奇珍确实让我眼界大开！不用补仙元石了，在上方选好交换之物直接点「确认交换 · 交割」吧。』」`,
        offer: { price: tip, currency: stall.currency, status: '已谈妥' },
      };
    }
    return {
      clean: `「${stall.seller}隔界传来声音：『我对你们世界的普通石头没兴趣，只做以物换物。我想要的是：${stall.barterWant || '蛊界高转仙材或奇蛊'}——亮出你的筹码吧。』」`,
      offer: { price: currentPrice, currency: stall.currency, status: '议价中' },
    };
  }
  if (/成交|就这个价|一言为定|成交吧|好就按/.test(txt)) {
    return {
      clean: isSell
        ? `「痛快！${currentPrice} 块${stall.currency}，我这就将仙元石打入宝黄天灵处，阁下点确认交割便是！」`
        : `「阁下爽快！就按 ${currentPrice} 块${stall.currency} 成交，我已将货送至宝黄天灵处，你点下方确认交割即可。」`,
      offer: { price: currentPrice, currency: stall.currency, status: '已谈妥' },
    };
  }
  const numMatch = txt.match(/(\d+)\s*(?:块|颗|枚)?(?:仙元石|元石)?/);
  if (numMatch) {
    const bid = Math.max(1, parseInt(numMatch[1], 10));
    const floor = Math.max(1, Math.round(stall.price * 0.78));
    const ceil = Math.round(stall.price * 1.18);
    if (!isSell) {
      if (bid >= currentPrice) {
        return {
          clean: `「${bid} 块${stall.currency}？那正合我意！直接找天灵交割吧！」`,
          offer: { price: bid, currency: stall.currency, status: '已谈妥' },
        };
      }
      if (bid >= floor) {
        const counter = Math.max(floor, Math.round((bid + currentPrice) / 2));
        return {
          clean: `「阁下砍价倒狠……这货的宝光摆在眼皮底下做不得假。这样，各退一步，${counter} 块${stall.currency}，不能再低了！」`,
          offer: { price: counter, currency: stall.currency, status: '议价中' },
        };
      }
      const nextP = Math.max(floor, currentPrice - Math.max(1, Math.round(stall.price * 0.08)));
      return {
        clean: `「哼，${bid} 块连我进宝黄天的宝光税和本钱都不够！诚心要的话，最低给你算到 ${nextP} 块${stall.currency}。」`,
        offer: { price: nextP, currency: stall.currency, status: '议价中' },
      };
    } else {
      if (bid <= ceil) {
        const counter = Math.min(ceil, Math.round((bid + currentPrice) / 2));
        return {
          clean: `「阁下这批货成色确实不错，我加到 ${counter} 块${stall.currency} 收了，点交割立刻过账！」`,
          offer: { price: counter, currency: stall.currency, status: '议价中' },
        };
      }
      return {
        clean: `「${bid} 块太虚高了，宝黄天里这档货行情我都盯着呢！最多给到 ${ceil} 块${stall.currency}，行就成交。」`,
        offer: { price: ceil, currency: stall.currency, status: '议价中' },
      };
    }
  }
  if (/验货|宝光|真假|成色|品质/.test(txt)) {
    return {
      clean: `「宝黄天里宝光高低由天灵定夺，${stall.light}岂能作伪？货色绝对足秤，阁下放心验看便是。现价 ${currentPrice} 块${stall.currency}，不知阁下出多少？」`,
      offer: { price: currentPrice, currency: stall.currency, status: '议价中' },
    };
  }
  if (/抵价|换|以物易物|材料/.test(txt)) {
    const nextP = Math.max(1, Math.round(currentPrice * 0.85));
    return {
      clean: `「若阁下愿拿仙窍仓中紧俏仙材抵一部分，现金可折让至 ${nextP} 块${stall.currency}；成交时在下方选定抵价材料一并交给天灵即可。」`,
      offer: { price: nextP, currency: stall.currency, status: '议价中' },
    };
  }
  const gentle = isSell
    ? Math.round(currentPrice * 1.05)
    : Math.max(1, currentPrice - Math.max(1, Math.round(currentPrice * 0.07)));
  return {
    clean: isSell
      ? `「我诚心收阁下这桩货，先出 ${gentle} 块${stall.currency}，若合心意直接报个底价或点成交。」`
      : `「宝黄天里讲究速战速决，念在阁下爽快，让一步到 ${gentle} 块${stall.currency}，要不要拿走？」`,
    offer: { price: gentle, currency: stall.currency, status: '议价中' },
  };
}

export function createTreasureHeavenModal({ baseUrl, mountRoot = null, useTopWindow = true, onStateChanged = null } = {}) {
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const resolvedTop = resolveTopWindow();
  const doc = (mountRoot && mountRoot.ownerDocument) || (useTopWindow ? resolvedTop.document : document);
  const topWin = doc.defaultView || resolvedTop;
  ensureStylesheetInDoc(base, doc);

  let ownedHost = null;
  let hostRoot = mountRoot;
  if (!hostRoot) {
    ownedHost = doc.createElement('div');
    ownedHost.className = 'gz-v6-root';
    ownedHost.dataset.gzBhtPortal = '1';
    doc.body.appendChild(ownedHost);
    hostRoot = ownedHost;
  }

  function el(tag, cls, text) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  let apiCfg = loadApiConfig(topWin);
  let curData = {};
  let activeTab = 'market'; // 'market' | 'chat' | 'sell' | 'config'
  let activeCat = 'all';
  let searchQuery = '';
  let dynamicStalls = [];
  let dynamicMvStalls = [];
  let offlineShift = 0;
  let offlineMvShift = 0;
  let activeStall = null;
  let chatBusy = false;
  let marketBusy = false;
  let lastDealSummary = '';

  function scopeKey(prefix) {
    return prefix + getScopeId(topWin);
  }
  function loadChats() {
    try {
      const raw = topWin.localStorage.getItem(scopeKey(CHAT_STORAGE_KEY));
      return raw ? JSON.parse(raw) : {};
    } catch (_) { return {}; }
  }
  function saveChats(map) {
    try { topWin.localStorage.setItem(scopeKey(CHAT_STORAGE_KEY), JSON.stringify(map)); } catch (_) {}
  }
  function loadLogs() {
    try {
      const raw = topWin.localStorage.getItem(scopeKey(LOG_STORAGE_KEY));
      return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
  }
  function saveLogs(arr) {
    try { topWin.localStorage.setItem(scopeKey(LOG_STORAGE_KEY), JSON.stringify(arr.slice(0, 20))); } catch (_) {}
  }

  let chatStore = loadChats();
  let txLogs = loadLogs();

  // ── Top-layer native <dialog> ──
  const bg = el('dialog', 'gz-bht-bg');
  bg.dataset.gzVer = '7.1.0';
  bg.setAttribute('aria-modal', 'true');
  bg.setAttribute('aria-label', '宝黄天 · 神念小手机');

  const phone = el('div', 'gz-bht-phone');
  const statusBar = el('div', 'gz-bht-statusbar');
  const statusL = el('div', 'gz-bht-sb-left');
  statusL.appendChild(el('span', 'gz-gold-dot'));
  statusL.appendChild(el('strong', '', '宝黄天 · 神念玉简'));
  const apiBadge = el('span', 'gz-bht-api-pill', '');
  statusL.appendChild(apiBadge);

  const closeBtn = el('button', 'gz-btn', '断开神念');
  closeBtn.type = 'button';
  closeBtn.style.minHeight = '28px';
  closeBtn.style.padding = '2px 10px';
  statusBar.appendChild(statusL);
  statusBar.appendChild(closeBtn);

  const walletBar = el('div', 'gz-bht-wallet');
  const mainBody = el('div', 'gz-bht-body');

  const tabBar = el('nav', 'gz-bht-nav');
  const navTabs = [
    ['market', '逛宝光'],
    ['chat', '神念砍价'],
    ['sell', '挂摊求购'],
    ['config', 'API与账单'],
  ];
  const navBtns = new Map();
  navTabs.forEach(([tid, lbl]) => {
    const b = el('button', 'gz-bht-nav-btn', lbl);
    b.type = 'button';
    b.addEventListener('click', () => { activeTab = tid; render(); });
    navBtns.set(tid, b);
    tabBar.appendChild(b);
  });

  const toastEl = el('div', 'gz-bht-toast');
  let toastTimer = 0;
  function toast(msg, bad = false) {
    toastEl.textContent = String(msg);
    toastEl.className = 'gz-bht-toast is-show' + (bad ? ' is-bad' : '');
    topWin.clearTimeout(toastTimer);
    toastTimer = topWin.setTimeout(() => toastEl.classList.remove('is-show'), 3200);
  }

  phone.appendChild(statusBar);
  phone.appendChild(walletBar);
  phone.appendChild(mainBody);
  phone.appendChild(tabBar);
  phone.appendChild(toastEl);
  bg.appendChild(phone);
  hostRoot.appendChild(bg);

  let syncTimer = 0;
  function syncViewportRect() {
    if (!bg.classList.contains('is-open')) return;
    const vv = topWin.visualViewport;
    const vw = Math.max(240, Math.round((vv && vv.width) || topWin.innerWidth || doc.documentElement.clientWidth || 390));
    const vh = Math.max(240, Math.round((vv && vv.height) || topWin.innerHeight || doc.documentElement.clientHeight || 640));
    const isMobile = vw <= 540;
    const padY = isMobile ? 8 : 20;
    const padX = isMobile ? 8 : 20;

    bg.style.setProperty('position', 'fixed', 'important');
    bg.style.setProperty('display', 'flex', 'important');
    bg.style.setProperty('flex-direction', 'column', 'important');
    bg.style.setProperty('align-items', 'center', 'important');
    bg.style.setProperty('justify-content', 'center', 'important');
    bg.style.setProperty('inset', 'auto', 'important');
    bg.style.setProperty('top', '0px', 'important');
    bg.style.setProperty('left', '0px', 'important');
    bg.style.setProperty('right', 'auto', 'important');
    bg.style.setProperty('bottom', 'auto', 'important');
    bg.style.setProperty('width', vw + 'px', 'important');
    bg.style.setProperty('height', vh + 'px', 'important');
    bg.style.setProperty('max-width', 'none', 'important');
    bg.style.setProperty('max-height', 'none', 'important');
    bg.style.setProperty('margin', '0', 'important');
    bg.style.setProperty('border', '0', 'important');
    bg.style.setProperty('border-radius', '0', 'important');
    bg.style.setProperty('padding', `${padY}px ${padX}px`, 'important');
    bg.style.setProperty('box-sizing', 'border-box', 'important');
    bg.style.setProperty('overflow', 'hidden', 'important');
    bg.style.setProperty('transform', 'none', 'important');

    try {
      const r = bg.getBoundingClientRect();
      const targetTop = (vv && vv.offsetTop) ? vv.offsetTop : 0;
      const targetLeft = (vv && vv.offsetLeft) ? vv.offsetLeft : 0;
      if (Math.abs(r.top - targetTop) > 1.5) bg.style.setProperty('top', Math.round(targetTop - r.top) + 'px', 'important');
      if (Math.abs(r.left - targetLeft) > 1.5) bg.style.setProperty('left', Math.round(targetLeft - r.left) + 'px', 'important');
    } catch (_) {}

    const phoneW = isMobile ? Math.max(240, vw - padX * 2) : Math.min(460, vw - padX * 2);
    const phoneH = Math.min(780, Math.max(360, vh - padY * 2));
    phone.style.setProperty('width', phoneW + 'px', 'important');
    phone.style.setProperty('height', phoneH + 'px', 'important');
    phone.style.setProperty('max-height', (vh - padY * 2) + 'px', 'important');
  }

  let vpBound = false;
  function bindVp() {
    if (vpBound) return;
    vpBound = true;
    topWin.addEventListener('resize', syncViewportRect, { passive: true });
    topWin.addEventListener('scroll', syncViewportRect, { passive: true });
    if (topWin.visualViewport) {
      topWin.visualViewport.addEventListener('resize', syncViewportRect);
      topWin.visualViewport.addEventListener('scroll', syncViewportRect);
    }
  }
  function unbindVp() {
    if (!vpBound) return;
    vpBound = false;
    topWin.removeEventListener('resize', syncViewportRect);
    topWin.removeEventListener('scroll', syncViewportRect);
    if (topWin.visualViewport) {
      topWin.visualViewport.removeEventListener('resize', syncViewportRect);
      topWin.visualViewport.removeEventListener('scroll', syncViewportRect);
    }
  }

  function sendNoteToMainChat(noteText) {
    const ta = doc.getElementById('send_textarea');
    if (!ta) {
      try {
        if (topWin.navigator && topWin.navigator.clipboard) {
          topWin.navigator.clipboard.writeText(noteText);
          toast('未检测到酒馆输入框，已复制交割纪要到剪贴板');
          return;
        }
      } catch (_) {}
      toast('未检测到酒馆输入框，请手动复述交割纪要', true);
      return;
    }
    const existing = String(ta.value || '').trim();
    ta.value = existing ? `${existing}\n${noteText}` : noteText;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.focus();
    toast('已将宝黄天交割纪要填入酒馆输入框（不自动覆盖原有文字）');
  }

  function refreshSnapshot(explicitData = null) {
    if (explicitData && typeof explicitData === 'object') {
      curData = explicitData;
      return;
    }
    const snap = readMvuSnapshot(topWin);
    if (snap.statData) curData = snap.statData;
  }

  function getFeedPlan() {
    return buildFeedPlan(curData);
  }

  function getAllStalls() {
    const { recs } = getFeedPlan();
    const rotated = offlineShift > 0
      ? [...CURATED_STALLS.slice(offlineShift % CURATED_STALLS.length), ...CURATED_STALLS.slice(0, offlineShift % CURATED_STALLS.length)]
      : CURATED_STALLS;
    const regular = [...dynamicStalls, ...recs, ...rotated];
    if (!isMultiverseEnabled(curData)) return regular;
    const mvRot = offlineMvShift > 0
      ? [...MULTIVERSE_STALLS.slice(offlineMvShift % MULTIVERSE_STALLS.length), ...MULTIVERSE_STALLS.slice(0, offlineMvShift % MULTIVERSE_STALLS.length)]
      : MULTIVERSE_STALLS;
    return [...regular, ...dynamicMvStalls, ...mvRot];
  }

  function getChatSession(stall) {
    if (!chatStore[stall.id]) {
      const greeting = stall.barterOnly
        ? `「跨界神念接通——对面是来自「${stall.origin || '诸天异界'}」的【${stall.seller}】：『你就是那位能连上大千世界通道的蛊界异客？我手头这件「${stall.name}」（${stall.light}）只做以物换物——我想要：${stall.barterWant || '蛊界高转仙材或奇蛊'}。亮出你那边的筹码吧。』」`
        : (stall.mode === 'sell'
          ? `「阁下挂出的『${stall.name}』（${stall.light}）宝光不错，在下愿出 ${stall.price} 块${stall.currency} 收下，不知阁下意下如何？」`
          : `「阁下神念驻足，可是看上了这桩『${stall.name}』？${stall.light}货真价实，开价 ${stall.price} 块${stall.currency}，诚心要的话可报个实价，或拿仙材抵扣。」`);
      chatStore[stall.id] = {
        stall,
        agreedPrice: stall.price,
        currency: stall.currency || '仙元石',
        barterNote: '',
        status: '议价中',
        messages: [{ role: 'seller', text: greeting, ts: Date.now() }],
      };
      saveChats(chatStore);
    }
    return chatStore[stall.id];
  }

  function openStallChat(stall) {
    activeStall = stall;
    getChatSession(stall);
    activeTab = 'chat';
    render();
  }

  async function refreshAiStalls() {
    if (marketBusy) return;
    const isMv = activeCat === 'multiverse' && isMultiverseEnabled(curData);
    if (apiCfg.apiMode === 'offline') {
      if (isMv) {
        offlineMvShift = (offlineMvShift + 4) % MULTIVERSE_STALLS.length;
        toast('已轮换一批大千世界 ACG 以物换物摊位（配 API 可按作品名实时刷新任意奇物）。');
      } else {
        offlineShift = (offlineShift + 5) % CURATED_STALLS.length;
        toast('已轮换一批宝黄天现货摊位（配置独立 API 或酒馆 API 可按需求实时生成新摊位）。');
      }
      render();
      return;
    }
    marketBusy = true;
    render();
    try {
      const cult = curData.修为 || {};
      const gus = records(curData.持有蛊虫).map((g) => g.key).slice(0, 8).join('、') || '未登记';
      const prompt = isMv
        ? [
            {
              role: 'system',
              content: '你是《蛊真人》原创/沙盒线专属「宝黄天·大千世界」诸天以物换物集市生成器。严守世界隔离规则：所有异界 ACG 道具只属于对应 ACG 世界，绝非蛊界本土产物，且交易对象 seller 必须是该 ACG 作品里真实有名字的原著角色（例如火影的大蛇丸/志村团藏/宇智波带土、漫威的收藏家蒂万/奇异博士、海贼的多弗朗明哥、死神的浦原喜助、Fate的吉尔伽美什、咒术的伏黑甚尔、宝可梦的坂木、崩坏/原神/JOJO等对应原著角色），严禁使用蛊界蛊仙或无名散修作为卖家！只输出一个合法 JSON 数组，包含 4 个对象，禁止输出多余文字或 markdown 代码块。每个对象必须含字段：name(该作品标志性道具/血脉/神器), origin(出处作品名), rank(如"大千奇物·法则道具"), powerTier(等价蛊界战力档，必须锚定在"等价五转凡级 / 等价六转仙级 / 等价七转仙级 / 等价八转准法则"四档之一，绝不超九转), dao(在蛊界最接近的流派，如"宙道相类"、"魂道相类"), barterWant(25字内，写明该 ACG 角色想从玩家手里换取的蛊界仙材、胆识蛊、寿蛊、仙蛊方或奇蛊), light(如"诸天宝光七丈五尺"), seller(该 ACG 世界原著具名角色名，严禁写模糊代号), persona(一句话还原该原著角色的性格与说话口吻), desc(45字内，写出原物特性及落入蛊界后的道痕衔接与合理代价)。',
            },
            {
              role: 'user',
              content: `买家修为：${cult.境界 || '六转'}；持有蛊虫：${gus}；检索作品或关键词：${searchQuery || '随机热门 ACG 奇物（如漫威、火影、海贼、龙珠、Fate、死神、咒术等）'}。请生成 4 个大千世界以物换物新摊位。`,
            },
          ]
        : [
            {
              role: 'system',
              content: '你是《蛊真人》宝黄天集市生成器。只输出一个合法 JSON 数组，包含 4 个对象，禁止输出多余文字或 markdown 代码块。每个对象必须含字段：name(商品名), cat(gu/material/rare/feed/beast，其中 gu 为批量凡蛊或奇蛊、material 为仙材、rare 为仙蛊方/杀招传承/仙蛊屋残件/毛民工坊/寿蛊等珍贵道具、feed 为喂养食料、beast 为荒兽养殖), rank(如六转/七转仙材或批量凡蛊), dao(流派), price(整数), currency("仙元石"), light(如"宝光三丈二尺"), seller(匿名神念代号), persona(一句话卖家性格), desc(40字内原著风描述)。注意：春秋蝉/似水流年/日蛊/月蛊/年蛊自饮光阴长河河水、定仙游食青提仙元，均无需外购食料，严禁为其生成食料摊位。',
            },
            {
              role: 'user',
              content: `当前买家修为：${cult.境界 || '六转'}；持有蛊虫：${gus}；检索意向：${searchQuery || (activeCat === 'all' ? '批量凡蛊、仙材奇物、珍贵秘方道具与合理喂养食料' : activeCat)}。请生成 4 个贴合《蛊真人》原著物价与设定的宝黄天新摊位。`,
            },
          ];
      const raw = await callTreasureLlm(topWin, apiCfg, prompt, { maxTokens: 2400, timeoutMs: 60000 });
      const { stalls: arr, rescued } = parseStallArrayFromRaw(raw);
      if (!Array.isArray(arr) || !arr.length) throw new Error('摊位数组为空');
      if (isMv) {
        dynamicMvStalls = arr.slice(0, 4).map((it, idx) => ({
          id: 'dyn-mv-' + Date.now() + '-' + idx,
          cat: 'multiverse',
          barterOnly: true,
          origin: cleanLine(it.origin) || '诸天异界',
          name: cleanLine(it.name || it.title || it.商品) || '诸天奇物',
          rank: cleanLine(it.rank) || '大千奇物',
          powerTier: cleanLine(it.powerTier) || '等价六转仙级档',
          dao: cleanLine(it.dao) || '诸天法则',
          price: 0,
          currency: '仙元石',
          barterWant: cleanLine(it.barterWant) || '蛊界高转仙材、寿蛊或珍稀传承交换',
          light: cleanLine(it.light) || '诸天宝光七丈',
          lightPct: 92,
          seller: cleanLine(it.seller) || '诸天游商神念',
          persona: cleanLine(it.persona) || '只认以物换物的异界旅商，看重蛊界奇珍。',
          desc: cleanLine(it.desc) || '来自大千世界的奇异造物。',
          mode: 'buy',
        }));
        toast(rescued
          ? `大千世界传讯略有截断，已抢救出 ${dynamicMvStalls.length} 件诸天奇珍！`
          : `大千世界宝光震动！刷新出 ${dynamicMvStalls.length} 件诸天以物换物奇珍！`);
      } else {
        dynamicStalls = arr.slice(0, 4).map((it, idx) => ({
          id: 'dyn-' + Date.now() + '-' + idx,
          cat: ['gu', 'material', 'rare', 'feed', 'beast'].includes(it.cat) ? it.cat : 'material',
          name: cleanLine(it.name || it.title || it.商品) || '神秘仙材',
          rank: cleanLine(it.rank) || '六转',
          dao: cleanLine(it.dao) || '综合',
          guType: /仙蛊/.test(String(it.name || it.title || it.商品 || '') + String(it.rank || '')) ? '仙蛊' : '凡蛊',
          price: Math.max(1, Math.round(Number(it.price) || 12)),
          currency: it.currency === '元石' ? '元石' : '仙元石',
          light: cleanLine(it.light) || '宝光二丈五尺',
          lightPct: Math.min(98, Math.max(20, Math.round((Number(it.price) || 12) * 1.8))),
          seller: cleanLine(it.seller) || '匿迹神念',
          persona: cleanLine(it.persona) || '精明务实，讲究以物易物或现石交割。',
          desc: cleanLine(it.desc) || '宝黄天新现奇珍。',
          mode: 'buy',
        }));
        toast(rescued
          ? `神念传讯略有截断，已抢救出 ${dynamicStalls.length} 处宝光摊位！`
          : `宝黄天灵感应到 ${dynamicStalls.length} 处新宝光摊位！`);
      }
    } catch (err) {
      toast(String(err && err.message || err), true);
    } finally {
      marketBusy = false;
      render();
    }
  }

  async function sendBargainMessage(userText) {
    if (!activeStall || chatBusy) return;
    const msg = cleanLine(userText);
    if (!msg) return;
    const sess = getChatSession(activeStall);
    sess.messages.push({ role: 'user', text: msg, ts: Date.now() });
    saveChats(chatStore);
    chatBusy = true;
    render();

    try {
      let parsed;
      if (apiCfg.apiMode === 'offline') {
        parsed = offlineSellerReply(activeStall, msg, sess.agreedPrice);
      } else {
        const res = curData.资源 || {};
        const mats = records(res.材料).map((m) => `${m.key}(${m.value})`).slice(0, 8).join('、') || '无';
        const goods = records(res.财货).map((g) => g.key).slice(0, 6).join('、') || '无';
        const heldGus = records(curData.持有蛊虫).map((g) => g.key).slice(0, 8).join('、') || '无';
        const isSell = activeStall.mode === 'sell';
        const sysPrompt = activeStall.barterOnly
          ? `你正在透过《蛊真人》主角专属的「宝黄天·大千世界」跨界通道，直接扮演来自「${activeStall.origin || '异界'}」的原著角色【${activeStall.seller}】（性格与口吻：${activeStall.persona}），正在隔界与蛊界来客（用户）以物换物。你拿出的物品是「${activeStall.name}」（${activeStall.light}，说明：${activeStall.desc}），交换意向：${activeStall.barterWant || '蛊界高转仙材或奇蛊'}。买家当前拥有的蛊界筹码——材料：${mats}；财货：${goods}；持有蛊虫：${heldGus}。严守世界隔离铁律：①你身处自己的「${activeStall.origin || '原世界'}」只隔界交易，绝不会亲自降临蛊界；②你这件异界奇物在蛊界绝无本土存货，唯有用户能透过大千世界通道与你接触；③保持你本人原著的鲜明说话风格与算计，可以纯以物换物（补差填 0）或要求补少量仙元石作渡界耗损。每次只用 2~4 句角色原汁原味口语回应，最后另起一行严格附上标签 [[OFFER:需补差仙元石整数(纯换填0)|仙元石|议价中或已谈妥或崩盘]]。`
          : (isSell
            ? `你正在《蛊真人》的「宝黄天」中扮演一位匿名蛊仙买家「${activeStall.seller}」（性格：${activeStall.persona}），正在通过神念向卖家（用户）砍价收购「${activeStall.name}」（${activeStall.light}，描述：${activeStall.desc}，当前议价：${sess.agreedPrice} ${sess.currency}）。严守原著宝黄天匿名规矩，每次只用 2~4 句古风口语回应，禁止泄露现代术语；最后另起一行严格附上标签 [[OFFER:数字|${sess.currency}|议价中或已谈妥或崩盘]]。`
            : `你正在《蛊真人》的「宝黄天」中扮演匿名蛊仙摊主「${activeStall.seller}」（性格：${activeStall.persona}），出售「${activeStall.name}」（${activeStall.rank}，${activeStall.light}，原开价 ${activeStall.price} ${sess.currency}，当前议价 ${sess.agreedPrice} ${sess.currency}，描述：${activeStall.desc}）。买家仓中可抵价材料：${mats}。严守原著宝黄天规矩（宝光高低由天灵定夺作不得假，但卖家可吹嘘稀缺度、可接受合理砍价或材料抵扣）。每次仅用 2~4 句干练口语回复，最后另起一行严格附上标签 [[OFFER:当前最新报价整数|${sess.currency}|议价中或已谈妥或崩盘]]。`);
        const history = sess.messages.slice(-10).map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.text,
        }));
        const raw = await callTreasureLlm(topWin, apiCfg, [{ role: 'system', content: sysPrompt }, ...history], { maxTokens: 1024, timeoutMs: 45000 });
        parsed = parseOfferTag(raw);
      }
      sess.messages.push({ role: 'seller', text: parsed.clean || '「……阁下再想想吧。」', ts: Date.now() });
      if (parsed.offer) {
        sess.agreedPrice = parsed.offer.price;
        sess.currency = parsed.offer.currency;
        sess.status = parsed.offer.status;
      }
      saveChats(chatStore);
    } catch (err) {
      toast(String(err && err.message || err), true);
      sess.messages.push({ role: 'system', text: '神念传讯失败：' + String(err && err.message || err), ts: Date.now() });
      saveChats(chatStore);
    } finally {
      chatBusy = false;
      render();
    }
  }

  async function settleDeal(stall, finalPrice, currency, barterSpec = '', barterCustomNote = '') {
    const price = Math.max(0, Math.round(Number(finalPrice) || 0));
    const isSell = stall.mode === 'sell';
    const isBarter = Boolean(stall.barterOnly);
    const curKey = currency === '元石' ? '元石' : '仙元石';
    const customOffer = cleanLine(barterCustomNote);

    if (isBarter && !barterSpec && !customOffer && price <= 0) {
      toast('大千世界讲究以物换物：请先选择交换的蛊界物品，或填写筹码说明再交割。', true);
      return;
    }

    const res = curData.资源 || {};
    const curBal = Number(res[curKey] ?? 0) || 0;
    if (!isSell && curBal < price) {
      toast(`${curKey}不足（当前 ${curBal}，需 ${price}）；可继续砍价、用材料抵扣或调整成交价。`, true);
      return;
    }

    // 解析 barterSpec: 支持 'mat:名称' / 'goods:名称' / 'gu:名称' / 'prod:名称' 或旧式裸材料名
    let bKind = '';
    let bKey = '';
    if (barterSpec) {
      const m = String(barterSpec).match(/^(mat|goods|gu|prod):(.+)$/);
      if (m) { bKind = m[1]; bKey = m[2]; } else { bKind = 'mat'; bKey = String(barterSpec); }
    }

    const result = await mutateMvuStatData(topWin, (sd) => {
      if (!sd.资源 || typeof sd.资源 !== 'object') sd.资源 = { 元石: 0, 仙元石: 0, 材料: {}, 财货: {} };
      if (!sd.资源.材料 || typeof sd.资源.材料 !== 'object') sd.资源.材料 = {};
      if (!sd.资源.财货 || typeof sd.资源.财货 !== 'object') sd.资源.财货 = {};
      if (!sd.持有蛊虫 || typeof sd.持有蛊虫 !== 'object') sd.持有蛊虫 = {};

      const nowBal = Number(sd.资源[curKey] ?? 0) || 0;
      if (isSell) {
        sd.资源[curKey] = Math.max(0, nowBal + price);
        if (stall.sellSourceKey && Object.prototype.hasOwnProperty.call(sd.资源.材料, stall.sellSourceKey)) {
          delete sd.资源.材料[stall.sellSourceKey];
        }
      } else {
        sd.资源[curKey] = Math.max(0, nowBal - price);
        if (bKind === 'mat' && bKey && Object.prototype.hasOwnProperty.call(sd.资源.材料, bKey)) {
          delete sd.资源.材料[bKey];
        } else if (bKind === 'goods' && bKey && Object.prototype.hasOwnProperty.call(sd.资源.财货, bKey)) {
          delete sd.资源.财货[bKey];
        } else if (bKind === 'gu' && bKey && Object.prototype.hasOwnProperty.call(sd.持有蛊虫, bKey)) {
          delete sd.持有蛊虫[bKey];
        }

        if (stall.cat === 'gu') {
          sd.持有蛊虫[stall.name] = {
            转数: (String(stall.rank || '').match(/[一二三四五六七八九]转/) || ['五转'])[0],
            道系: stall.dao || '综合',
            类型: stall.guType || (/仙蛊/.test(stall.name + stall.rank) ? '仙蛊' : '凡蛊'),
            定位: '宝黄天购得',
            状态: '活跃',
            能力: stall.desc || '宝黄天交割入窍',
            代价: '按蛊性定期喂养',
            来源: '宝黄天交割',
            存放: '仙窍',
          };
        } else if (stall.cat === 'multiverse') {
          sd.资源.财货[stall.name] = `源自${stall.origin || '诸天'}｜${stall.powerTier || '等价六转仙级档'}｜与${stall.seller}隔界以物换物（玩家独有大千世界奇物）`;
        } else if (stall.cat === 'rare') {
          const prevVal = sd.资源.财货[stall.name];
          sd.资源.财货[stall.name] = prevVal ? `${prevVal} + 新购1份` : `${stall.rank || '宝黄天奇珍'}（天灵交割）`;
        } else {
          const prevVal = sd.资源.材料[stall.name];
          sd.资源.材料[stall.name] = prevVal ? `${prevVal} + 新购1份` : `1份（${stall.rank || '宝黄天交割'}）`;
        }
      }
    }, { fallbackData: curData });

    const offerParts = [];
    if (bKey) offerParts.push(bKind === 'prod' ? `福地产出批次「${bKey}」` : `「${bKey}」`);
    if (customOffer) offerParts.push(customOffer);
    const offerStr = offerParts.join(' + ');
    const barterTxt = offerStr ? `（以${offerStr}抵换）` : '';
    const note = isSell
      ? `[宝黄天交割] 我在宝黄天将「${stall.name}」卖予匿名神念「${stall.seller}」，经天灵交割净得 ${price} 块${curKey}。`
      : (isBarter
        ? `[宝黄天·大千世界交割] 我透过唯有自身可触及的大千世界通道，隔界与「${stall.origin || '异界'}」的【${stall.seller}】以物换物成交：付出${offerStr || '约定奇珍'}${price > 0 ? `并补差 ${price} 块${curKey}` : ''}，换得「${stall.name}」（${stall.powerTier || '等价六转仙级档'}，${stall.light}，异界独有奇物，蛊界本土无人知晓亦无人持有）并由天灵直交入窍。`
        : `[宝黄天交割] 我耗费神念在宝黄天与「${stall.seller}」议价成交，支付 ${price} 块${curKey}${barterTxt}，购得「${stall.name}」（${stall.light}）并由天灵直交入窍。`);
    lastDealSummary = note;

    txLogs.unshift({
      id: 'tx-' + Date.now(),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      mode: isSell ? '卖出' : (isBarter ? '大千换物' : '买入'),
      item: stall.name,
      price: isBarter ? `${offerStr || '以物换物'}${price > 0 ? ` + ${price}${curKey}` : ''}` : `${price} ${curKey}`,
      seller: stall.seller,
      mvuOk: result.ok,
      note,
    });
    saveLogs(txLogs);

    if (result.statData) curData = result.statData;
    if (typeof onStateChanged === 'function' && result.statData) onStateChanged(result.statData);

    const sess = getChatSession(stall);
    sess.status = '已交割';
    sess.messages.push({
      role: 'system',
      text: result.ok
        ? `天灵交割完成！已直接同步至当前存档（方式：${result.mode}）。可点击下方按钮把交割纪要发回主聊天，让正文 AI 无缝衔接剧情。`
        : `已生成交割纪要（${result.error || '当前处于只读预览'}），请点击下方按钮发送回主聊天由 AI 记账。`,
      ts: Date.now(),
    });
    saveChats(chatStore);
    toast(result.ok ? `天灵交割成功！已同步更新 ${curKey} 与仓/窍清单` : '交割纪要已生成（离线预览未直写 MVU）');
    render();
  }

  function renderWallet() {
    const res = curData.资源 || {};
    const cult = curData.修为 || {};
    walletBar.replaceChildren();
    const w1 = el('span', 'gz-bht-witem');
    w1.appendChild(el('span', 'gz-sub', '仙元石'));
    w1.appendChild(el('b', 'gz-gold-txt', String(res.仙元石 ?? 0)));
    const w2 = el('span', 'gz-bht-witem');
    w2.appendChild(el('span', 'gz-sub', '元石'));
    w2.appendChild(el('b', '', String(res.元石 ?? 0)));
    const w3 = el('span', 'gz-bht-witem');
    w3.appendChild(el('span', 'gz-sub', '神念境界'));
    w3.appendChild(el('b', '', [cult.境界 || '六转', cult.生命层次 || '蛊仙'].filter(Boolean).join('·')));
    walletBar.appendChild(w1);
    walletBar.appendChild(w2);
    walletBar.appendChild(w3);

    const modeMap = {
      custom: apiCfg.apiKey ? '独立 API 已就绪' : '独立 API 未填密钥',
      tavern: hasTavernGenerateRaw(topWin) ? '酒馆 API 已就绪' : '酒馆 API 不可用',
      offline: '离线集市模式',
    };
    apiBadge.textContent = modeMap[apiCfg.apiMode] || '离线';
  }

  function renderMarket() {
    const wrap = el('div', 'gz-bht-pane');
    const mvOn = isMultiverseEnabled(curData);
    if (!mvOn && activeCat === 'multiverse') activeCat = 'all';

    // 搜索 + 神念刷新
    const topTools = el('div', 'gz-bht-search-row');
    const sIn = el('input', 'gz-cr-input-rect');
    sIn.type = 'text';
    sIn.value = searchQuery;
    sIn.placeholder = activeCat === 'multiverse'
      ? '搜作品或奇物（如 漫威 / 火影 / 无限手套 / 写轮眼）…'
      : '搜批量凡蛊、仙材、秘方道具或食料…';
    sIn.addEventListener('input', () => { searchQuery = sIn.value; renderMarketList(listBox); });
    const refBtn = el('button', activeCat === 'multiverse' ? 'gz-btn is-red' : 'gz-btn is-gold', marketBusy ? '感应中…' : (activeCat === 'multiverse' ? '刷新大千奇珍' : '神念刷新'));
    refBtn.type = 'button';
    refBtn.disabled = marketBusy;
    refBtn.addEventListener('click', refreshAiStalls);
    topTools.appendChild(sIn);
    topTools.appendChild(refBtn);
    wrap.appendChild(topTools);

    // 分类胶囊（原创线 / 沙盒线解锁「大千世界」专属以物换物分区）
    const catRow = el('div', 'gz-bht-cats');
    const visibleCats = mvOn ? [...CAT_LIST, ['multiverse', '大千世界']] : CAT_LIST;
    visibleCats.forEach(([cid, clbl]) => {
      const b = el('button', 'gz-gu-check-pill' + (activeCat === cid ? ' is-picked' : ''), clbl);
      b.type = 'button';
      if (cid === 'multiverse' && activeCat !== cid) {
        b.style.borderColor = 'rgba(224, 30, 43, 0.38)';
        b.style.color = '#b91c1c';
      }
      b.addEventListener('click', () => { activeCat = cid; render(); });
      catRow.appendChild(b);
    });
    wrap.appendChild(catRow);

    const listBox = el('div', 'gz-bht-stall-list');
    renderMarketList(listBox);
    wrap.appendChild(listBox);
    mainBody.appendChild(wrap);
  }

  function renderMarketList(listBox) {
    listBox.replaceChildren();
    const q = cleanLine(searchQuery).toLowerCase();
    const mvOn = isMultiverseEnabled(curData);
    const { selfFedNotes } = getFeedPlan();

    if (activeCat === 'multiverse' && mvOn) {
      const mvBanner = el('div', 'gz-bht-card');
      mvBanner.style.background = '#fff5f5';
      mvBanner.style.borderColor = 'rgba(224, 30, 43, 0.22)';
      mvBanner.style.padding = '10px 12px';
      mvBanner.appendChild(el('strong', '', '大千世界 · 玩家独享诸天通道（原创 / 沙盒线专属）'));
      mvBanner.appendChild(el('div', 'gz-sub', '仅你一人可隔界对接各 ACG 世界原著角色以物换物（如大蛇丸、志村团藏、宇智波带土、奇异博士、浦原喜助等）；这些奇物非蛊界产物，蛊界本土无人拥有。搜作品名点「刷新大千奇珍」可匹配对应角色。'));
      listBox.appendChild(mvBanner);
    } else if ((activeCat === 'feed' || activeCat === 'all') && !q && selfFedNotes.length) {
      const noteBox = el('div', 'gz-bht-card');
      noteBox.style.background = '#f4f7f9';
      noteBox.style.padding = '10px 12px';
      noteBox.appendChild(el('strong', '', '空窍免外购食料'));
      noteBox.appendChild(el('div', 'gz-sub', selfFedNotes.join('；')));
      listBox.appendChild(noteBox);
    }

    const stalls = getAllStalls().filter((st) => {
      if (activeCat === 'all') {
        // 默认「全部宝光」保持蛊界本界集市纯粹；仅搜关键词或点「大千世界」时显示异界摊位
        if (!q && st.cat === 'multiverse') return false;
      } else if (st.cat !== activeCat) {
        return false;
      }
      if (!q) return true;
      return `${st.name} ${st.origin || ''} ${st.rank} ${st.dao} ${st.barterWant || ''} ${st.desc} ${st.seller}`.toLowerCase().includes(q);
    });
    if (!stalls.length) {
      const emp = el('div', 'gz-bht-card');
      emp.appendChild(el('strong', '', '暂未搜到对应宝光'));
      emp.appendChild(el('div', 'gz-sub', activeCat === 'multiverse'
        ? '可点右上角「刷新大千奇珍」按关键词搜刮诸天 ACG 奇物，或换个作品名试试。'
        : '可点右上角「神念刷新」让宝黄天生成对应摊位，或切到「挂摊求购」发布求购神念。'));
      listBox.appendChild(emp);
      return;
    }
    stalls.forEach((st) => {
      const card = el('article', 'gz-bht-card');
      const head = el('div', 'gz-bht-card-head');
      const titleBox = el('div');
      titleBox.appendChild(el('strong', '', st.name));
      titleBox.appendChild(el('div', 'gz-sub', st.barterOnly ? `${st.rank} · 跨界交易者：${st.seller}` : `${st.rank} · ${st.seller}`));
      const priceTag = el('span', 'gz-bht-price', st.barterOnly ? '以物换物' : `${st.price} ${st.currency}`);
      if (st.barterOnly) {
        priceTag.style.background = 'rgba(224, 30, 43, 0.10)';
        priceTag.style.color = '#b91c1c';
      }
      head.appendChild(titleBox);
      head.appendChild(priceTag);
      card.appendChild(head);

      const lightRow = el('div', 'gz-bht-light-row');
      lightRow.appendChild(el('span', 'gz-gold-txt', st.light));
      const meter = el('span', 'gz-bht-light-meter');
      const fill = el('i');
      fill.style.width = `${st.lightPct || 50}%`;
      meter.appendChild(fill);
      lightRow.appendChild(meter);
      if (st.origin) lightRow.appendChild(el('span', 'gz-pill-tag is-red', st.origin));
      if (st.matchedGu) lightRow.appendChild(el('span', 'gz-pill-tag is-red', `适配 ${st.matchedGu}`));
      card.appendChild(lightRow);

      if (st.powerTier) {
        const tierLine = el('div', 'gz-sub', `蛊界战力对标：${st.powerTier}`);
        tierLine.style.color = '#8a5a00';
        tierLine.style.fontWeight = '700';
        card.appendChild(tierLine);
      }
      if (st.barterWant) {
        const wantLine = el('div', 'gz-sub', `交换意向：${st.barterWant}`);
        wantLine.style.color = '#111318';
        wantLine.style.fontWeight = '600';
        card.appendChild(wantLine);
      }
      card.appendChild(el('div', 'gz-sub', st.desc));

      const foot = el('div', 'gz-bht-card-foot');
      foot.appendChild(el('span', 'gz-sub', st.barterOnly ? '玩家独享通道 · 隔界换物' : '天灵验光 · 匿迹议价'));
      const goBtn = el('button', st.barterOnly ? 'gz-btn is-red' : 'gz-btn is-black', st.barterOnly ? '以物换物 ›' : '神念议价 ›');
      goBtn.type = 'button';
      goBtn.style.minHeight = '30px';
      goBtn.addEventListener('click', () => openStallChat(st));
      foot.appendChild(goBtn);
      card.appendChild(foot);
      listBox.appendChild(card);
    });
  }

  function renderChat() {
    const wrap = el('div', 'gz-bht-chat-wrap');
    if (!activeStall) {
      const empty = el('div', 'gz-bht-card');
      empty.appendChild(el('strong', '', '尚未接入某道交易神念'));
      empty.appendChild(el('div', 'gz-sub', '请先在「逛宝光」点选一个摊位发起砍价，或在「挂摊求购」挂出自己的仙材待买家报价。'));
      const backB = el('button', 'gz-btn is-gold', '去逛宝光集市');
      backB.type = 'button';
      backB.addEventListener('click', () => { activeTab = 'market'; render(); });
      empty.appendChild(backB);
      wrap.appendChild(empty);
      mainBody.appendChild(wrap);
      return;
    }

    const sess = getChatSession(activeStall);

    // 顶部交易头
    const header = el('div', 'gz-bht-chat-head');
    const hTop = el('div', 'gz-bht-card-head');
    const hInfo = el('div');
    hInfo.appendChild(el('strong', '', `${activeStall.mode === 'sell' ? '[卖] ' : ''}${activeStall.name}`));
    hInfo.appendChild(el('div', 'gz-sub', `${activeStall.seller} · ${activeStall.light} · 状态：${sess.status}`));
    const backBtn = el('button', 'gz-btn', '← 换摊');
    backBtn.type = 'button'; backBtn.style.minHeight = '26px'; backBtn.style.padding = '2px 8px';
    backBtn.addEventListener('click', () => { activeTab = 'market'; render(); });
    hTop.appendChild(hInfo);
    hTop.appendChild(backBtn);
    header.appendChild(hTop);

    // 实时成交区（普通摊位：谈妥价 + 选抵价材料；大千世界以物换物：选己方物品/自填筹码 + 可选仙元石补差）
    const dealBar = el('div', 'gz-bht-deal-bar');
    const isBarter = Boolean(activeStall.barterOnly);
    const priceIn = el('input', 'gz-cr-input-rect');
    priceIn.type = 'number';
    priceIn.min = '0';
    priceIn.value = String(sess.agreedPrice);
    priceIn.style.width = isBarter ? '66px' : '84px';
    priceIn.addEventListener('input', () => { sess.agreedPrice = Math.max(0, Number(priceIn.value) || 0); });
    const unitLbl = el('span', 'gz-gold-txt', sess.currency);

    let barterSel = null;
    let barterCustomIn = null;
    const mats = records(curData.资源 && curData.资源.材料);
    const goods = records(curData.资源 && curData.资源.财货);
    const prods = records(curData.窍藏 && curData.窍藏.福地产出);
    const vitalGu = String((curData.身份 && curData.身份.本命蛊) || '');
    const tradableGus = records(curData.持有蛊虫).filter((g) => !vitalGu || !vitalGu.includes(g.key));

    if (activeStall.mode !== 'sell') {
      const hasOpts = isBarter ? (mats.length || goods.length || prods.length || tradableGus.length) : mats.length;
      if (hasOpts) {
        barterSel = el('select', 'gz-cr-select');
        barterSel.style.maxWidth = isBarter ? '150px' : '130px';
        const opt0 = doc.createElement('option');
        opt0.value = '';
        opt0.textContent = isBarter ? '选己方交换物…' : '不抵材料';
        barterSel.appendChild(opt0);
        mats.forEach((m) => {
          const o = doc.createElement('option');
          o.value = 'mat:' + m.key;
          o.textContent = `${isBarter ? '材料' : '抵'}:${m.key}`;
          barterSel.appendChild(o);
        });
        if (isBarter) {
          goods.forEach((g) => {
            const o = doc.createElement('option');
            o.value = 'goods:' + g.key;
            o.textContent = `财货:${g.key}`;
            barterSel.appendChild(o);
          });
          prods.forEach((p) => {
            const o = doc.createElement('option');
            o.value = 'prod:' + p.key;
            o.textContent = `福地产出:${p.key}`;
            barterSel.appendChild(o);
          });
          tradableGus.forEach((g) => {
            const o = doc.createElement('option');
            o.value = 'gu:' + g.key;
            o.textContent = `蛊虫:${g.key}`;
            barterSel.appendChild(o);
          });
        }
      }
      if (isBarter) {
        barterCustomIn = el('input', 'gz-cr-input-rect');
        barterCustomIn.type = 'text';
        barterCustomIn.value = sess.barterNote || '';
        barterCustomIn.placeholder = '或自填交换筹码（如：五百只胆识蛊）';
        barterCustomIn.style.width = '100%';
        barterCustomIn.style.marginTop = '6px';
        barterCustomIn.addEventListener('input', () => { sess.barterNote = barterCustomIn.value; });
      }
    }

    const dealBtn = el('button', 'gz-btn is-red', activeStall.mode === 'sell' ? '收款交割' : (isBarter ? '确认交换 · 交割' : '确认成交 · 交割'));
    dealBtn.type = 'button';
    dealBtn.style.minHeight = '30px';
    dealBtn.style.marginLeft = 'auto';
    dealBtn.addEventListener('click', () => settleDeal(activeStall, priceIn.value, sess.currency, barterSel ? barterSel.value : '', barterCustomIn ? barterCustomIn.value : ''));

    if (isBarter) {
      if (barterSel) dealBar.appendChild(barterSel);
      dealBar.appendChild(el('span', 'gz-sub', '补差'));
      dealBar.appendChild(priceIn);
      dealBar.appendChild(unitLbl);
      dealBar.appendChild(dealBtn);
      header.appendChild(dealBar);
      if (barterCustomIn) header.appendChild(barterCustomIn);
    } else {
      dealBar.appendChild(el('span', 'gz-sub', '谈妥价'));
      dealBar.appendChild(priceIn);
      dealBar.appendChild(unitLbl);
      if (barterSel) dealBar.appendChild(barterSel);
      dealBar.appendChild(dealBtn);
      header.appendChild(dealBar);
    }

    if (lastDealSummary && sess.status === '已交割') {
      const sendMainBtn = el('button', 'gz-btn is-gold', '发送交割纪要回主聊天 ›');
      sendMainBtn.type = 'button';
      sendMainBtn.style.width = '100%';
      sendMainBtn.style.marginTop = '6px';
      sendMainBtn.addEventListener('click', () => sendNoteToMainChat(lastDealSummary));
      header.appendChild(sendMainBtn);
    }
    wrap.appendChild(header);

    // 聊天气泡流
    const feed = el('div', 'gz-bht-chat-feed');
    sess.messages.forEach((m) => {
      const bubble = el('div', 'gz-bht-msg is-' + m.role);
      bubble.appendChild(el('div', 'gz-bht-msg-body', m.text));
      feed.appendChild(bubble);
    });
    if (chatBusy) {
      const typing = el('div', 'gz-bht-msg is-seller');
      typing.appendChild(el('div', 'gz-bht-msg-body', '对方神念思量报价中…'));
      feed.appendChild(typing);
    }
    wrap.appendChild(feed);

    // 快捷砍价话术 + 输入框
    const quickBar = el('div', 'gz-bht-cats');
    const chips = activeStall.barterOnly
      ? ['「拿我仓中仙材与你交换」', '「搭上福地特产换这件奇物」', '「验看诸天宝光与蛊界兼容性」', '「就按此条件换了」']
      : (activeStall.mode === 'sell'
        ? ['「再加两成仙元石」', '「此货宝光足秤，不二价」', '「成交，过账吧」']
        : ['「再降三成仙元石」', '「验看宝光与成色」', '「拿我仓中仙材抵价」', '「就按此价成交」']);
    chips.forEach((txt) => {
      const b = el('button', 'gz-gu-check-pill', txt.replace(/[「」]/g, ''));
      b.type = 'button';
      b.addEventListener('click', () => sendBargainMessage(txt.replace(/[「」]/g, '')));
      quickBar.appendChild(b);
    });
    wrap.appendChild(quickBar);

    const comp = el('div', 'gz-bht-composer');
    const msgIn = el('input', 'gz-cr-input-rect');
    msgIn.type = 'text';
    msgIn.placeholder = '传出一道神念砍价、验货或以物易物…';
    msgIn.disabled = chatBusy;
    const sendBtn = el('button', 'gz-btn is-black', chatBusy ? '传讯中' : '发送神念');
    sendBtn.type = 'button';
    sendBtn.disabled = chatBusy;
    const doSend = () => {
      const val = msgIn.value;
      msgIn.value = '';
      sendBargainMessage(val);
    };
    sendBtn.addEventListener('click', doSend);
    msgIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doSend(); } });
    comp.appendChild(msgIn);
    comp.appendChild(sendBtn);
    wrap.appendChild(comp);

    mainBody.appendChild(wrap);
    topWin.requestAnimationFrame(() => { feed.scrollTop = feed.scrollHeight; });
  }

  function renderSellAndWant() {
    const wrap = el('div', 'gz-bht-pane');

    // 1. 从自身仓中材料 / 福地产出快捷挂摊
    const ownCard = el('section', 'gz-bht-card');
    ownCard.appendChild(el('strong', '', '挂出自身仙材 / 福地产出（招买家竞价）'));
    const mats = records(curData.资源 && curData.资源.材料);
    const prods = records(curData.窍藏 && curData.窍藏.福地产出);
    if (mats.length || prods.length) {
      const chipWrap = el('div', 'gz-bht-cats');
      mats.forEach((m) => {
        const b = el('button', 'gz-gu-check-pill', `材料：${m.key}`);
        b.type = 'button';
        b.addEventListener('click', () => {
          sellNameIn.value = m.key;
          sellDescIn.value = `仓中现存：${m.value}`;
          sellSourceKey = m.key;
        });
        chipWrap.appendChild(b);
      });
      prods.forEach((p) => {
        const b = el('button', 'gz-gu-check-pill', `产出：${p.key}`);
        b.type = 'button';
        b.addEventListener('click', () => {
          sellNameIn.value = p.key;
          const pv = p.value && typeof p.value === 'object' ? [p.value.周期, p.value.状态].filter(Boolean).join('·') : String(p.value || '');
          sellDescIn.value = `福地稳定产出（${pv || '现货'}）`;
          sellSourceKey = '';
        });
        chipWrap.appendChild(b);
      });
      ownCard.appendChild(chipWrap);
    } else {
      ownCard.appendChild(el('div', 'gz-sub', '当前仓中暂无登记材料或福地产出，可直接下方手填名称挂摊。'));
    }

    let sellSourceKey = '';
    const sellNameIn = el('input', 'gz-cr-input-rect'); sellNameIn.placeholder = '货品名（如：百尾龙鱼 / 六转火道仙材）';
    const sellPriceIn = el('input', 'gz-cr-input-rect'); sellPriceIn.type = 'number'; sellPriceIn.placeholder = '期望起拍价（仙元石，如 15）';
    const sellDescIn = el('input', 'gz-cr-input-rect'); sellDescIn.placeholder = '货品成色与宝光说明（选填）';
    const sellBtn = el('button', 'gz-btn is-gold', '亮出宝光 · 召买家议价 ›');
    sellBtn.type = 'button';
    sellBtn.addEventListener('click', () => {
      const nm = cleanLine(sellNameIn.value);
      const pr = Math.max(1, Math.round(Number(sellPriceIn.value) || 10));
      if (!nm) { toast('请填写要挂出的货品名', true); return; }
      const st = {
        id: 'sell-' + Date.now(),
        cat: 'material',
        name: nm,
        rank: '卖家自挂现货',
        dao: '贸易',
        price: pr,
        currency: '仙元石',
        light: pr >= 30 ? '宝光五丈' : (pr >= 12 ? '宝光二丈八尺' : '宝光一丈二尺'),
        lightPct: Math.min(95, Math.max(25, pr * 2)),
        seller: '西漠富商·流沙神念',
        persona: '眼光毒辣的宝黄天大买家，喜欢先压两成价试探卖家底线，但好货肯掏现石。',
        desc: cleanLine(sellDescIn.value) || '成色上乘，现货立交。',
        mode: 'sell',
        sellSourceKey,
      };
      openStallChat(st);
    });
    ownCard.appendChild(sellNameIn);
    ownCard.appendChild(sellPriceIn);
    ownCard.appendChild(sellDescIn);
    ownCard.appendChild(sellBtn);
    wrap.appendChild(ownCard);

    // 2. 发布求购神念（寻稀缺仙蛊/特定食料）
    const wantCard = el('section', 'gz-bht-card');
    wantCard.appendChild(el('strong', '', '发布求购神念（批量凡蛊 / 仙材 / 秘方道具 / 喂养食料）'));
    const wantIn = el('input', 'gz-cr-input-rect'); wantIn.placeholder = '求购目标（如：五千只气囊蛊 / 七转力道仙蛊方 / 魂道仙食）';
    const wantBudget = el('input', 'gz-cr-input-rect'); wantBudget.type = 'number'; wantBudget.placeholder = '心理预算（仙元石，如 25）';
    const wantBtn = el('button', 'gz-btn is-black', '发出求购神念 · 等摊主应声 ›');
    wantBtn.type = 'button';
    wantBtn.addEventListener('click', () => {
      const nm = cleanLine(wantIn.value);
      const pr = Math.max(1, Math.round(Number(wantBudget.value) || 18));
      if (!nm) { toast('请填写想求购的蛊虫或仙材名', true); return; }
      const st = {
        id: 'want-' + Date.now(),
        cat: /蛊/.test(nm) ? 'gu' : (/食|喂|血|蜜|酒|露/.test(nm) ? 'feed' : 'material'),
        name: nm,
        rank: '应声求购现货',
        dao: '定向寻宝',
        price: Math.round(pr * 1.15),
        currency: '仙元石',
        light: '宝光三丈',
        lightPct: 65,
        seller: '五域行脚·百宝神念',
        persona: '听闻求购特意赶来的奇货商，开价比买家预算略高一成半，留足砍价空间。',
        desc: `回应阁下求购神念而来的现货「${nm}」，真伪已过天灵宝光初验。`,
        mode: 'buy',
      };
      openStallChat(st);
    });
    wantCard.appendChild(wantIn);
    wantCard.appendChild(wantBudget);
    wantCard.appendChild(wantBtn);
    wrap.appendChild(wantCard);

    mainBody.appendChild(wrap);
  }

  function renderConfigAndLogs() {
    const wrap = el('div', 'gz-bht-pane');

    // API 配置卡
    const cfgCard = el('section', 'gz-bht-card');
    cfgCard.appendChild(el('strong', '', '宝黄天小手机 · 独立 API 配置'));
    cfgCard.appendChild(el('div', 'gz-sub', '密钥只存在你本机浏览器的 localStorage，绝不写入角色卡、PNG 或 MVU 存档。'));

    const modeSel = el('select', 'gz-cr-select');
    [
      ['custom', '独立 OpenAI 兼容 API（推荐：快且不占主聊天上下文）'],
      ['tavern', '复用酒馆当前 API（TavernHelper.generateRaw · 零跨域）'],
      ['offline', '纯离线集市模式（不调大模型，用内置行情议价）'],
    ].forEach(([val, lbl]) => {
      const o = doc.createElement('option'); o.value = val; o.textContent = lbl;
      modeSel.appendChild(o);
    });
    modeSel.value = apiCfg.apiMode;

    const customWrap = el('div', 'gz-bht-cfg-fields');
    const urlIn = el('input', 'gz-cr-input-rect'); urlIn.type = 'text'; urlIn.value = apiCfg.baseUrl; urlIn.placeholder = '如：https://api.deepseek.com/v1';
    const keyRow = el('div', 'gz-bht-search-row');
    const keyIn = el('input', 'gz-cr-input-rect'); keyIn.type = 'password'; keyIn.value = apiCfg.apiKey; keyIn.placeholder = 'sk-...（仅存本机浏览器）';
    const eyeBtn = el('button', 'gz-btn', '显隐'); eyeBtn.type = 'button';
    eyeBtn.addEventListener('click', () => { keyIn.type = keyIn.type === 'password' ? 'text' : 'password'; });
    keyRow.appendChild(keyIn); keyRow.appendChild(eyeBtn);
    const modIn = el('input', 'gz-cr-input-rect'); modIn.type = 'text'; modIn.value = apiCfg.model; modIn.placeholder = '如：deepseek-chat / gpt-4o-mini / gemini-2.5-flash';

    customWrap.appendChild(el('span', 'gz-cr-label', '接口地址 Base URL'));
    customWrap.appendChild(urlIn);
    customWrap.appendChild(el('span', 'gz-cr-label', 'API Key'));
    customWrap.appendChild(keyRow);
    customWrap.appendChild(el('span', 'gz-cr-label', '模型名 Model'));
    customWrap.appendChild(modIn);
    customWrap.hidden = modeSel.value !== 'custom';
    modeSel.addEventListener('change', () => { customWrap.hidden = modeSel.value !== 'custom'; });

    const btnRow = el('div', 'gz-bht-card-foot');
    const saveBtn = el('button', 'gz-btn is-black', '保存配置'); saveBtn.type = 'button';
    const testBtn = el('button', 'gz-btn is-gold', '测试连通'); testBtn.type = 'button';
    const testOut = el('div', 'gz-sub', '');

    function readFormCfg() {
      return {
        apiMode: modeSel.value,
        baseUrl: cleanLine(urlIn.value),
        apiKey: String(keyIn.value || '').trim(),
        model: cleanLine(modIn.value),
        temperature: 0.75,
      };
    }

    saveBtn.addEventListener('click', () => {
      apiCfg = readFormCfg();
      saveApiConfig(topWin, apiCfg);
      renderWallet();
      toast('宝黄天 API 配置已保存至本机浏览器');
    });

    testBtn.addEventListener('click', async () => {
      apiCfg = readFormCfg();
      saveApiConfig(topWin, apiCfg);
      renderWallet();
      if (apiCfg.apiMode === 'offline') {
        testOut.textContent = '离线模式无需联网，集市与砍价均可直接使用。';
        return;
      }
      testBtn.disabled = true;
      testOut.textContent = '正在向宝黄天试发一道神念…';
      try {
        const reply = await callTreasureLlm(topWin, apiCfg, [
          { role: 'system', content: '你是宝黄天灵，只回复六个字：宝光已通，请入市。' },
          { role: 'user', content: '测试连通' },
        ], { maxTokens: 256, timeoutMs: 30000 });
        testOut.textContent = `连通成功！回应：${stripModelThink(reply).slice(0, 40)}`;
        toast('宝黄天 API 测试连通成功！');
      } catch (err) {
        testOut.textContent = '测试失败：' + String(err && err.message || err);
        toast('连通测试未通过，请看下方提示', true);
      } finally {
        testBtn.disabled = false;
      }
    });

    btnRow.appendChild(saveBtn);
    btnRow.appendChild(testBtn);
    cfgCard.appendChild(el('span', 'gz-cr-label', '连接方式'));
    cfgCard.appendChild(modeSel);
    cfgCard.appendChild(customWrap);
    cfgCard.appendChild(btnRow);
    cfgCard.appendChild(testOut);
    wrap.appendChild(cfgCard);

    // 交割账单
    const logCard = el('section', 'gz-bht-card');
    logCard.appendChild(el('strong', '', `天灵交割账单（近 ${txLogs.length} 笔）`));
    if (!txLogs.length) {
      logCard.appendChild(el('div', 'gz-sub', '暂无成交记录。在「神念砍价」点击「确认成交 · 交割」后会自动归档于此。'));
    } else {
      txLogs.forEach((tx) => {
        const row = el('div', 'gz-bht-tx-row');
        const info = el('div');
        info.appendChild(el('strong', '', `[${tx.mode}] ${tx.item} · ${tx.price}`));
        info.appendChild(el('div', 'gz-sub', `${tx.time} · ${tx.seller} · ${tx.mvuOk ? '已直写存档' : '待主聊记账'}`));
        const sendB = el('button', 'gz-btn', '发回主聊');
        sendB.type = 'button'; sendB.style.minHeight = '26px'; sendB.style.padding = '2px 8px';
        sendB.addEventListener('click', () => sendNoteToMainChat(tx.note));
        row.appendChild(info);
        row.appendChild(sendB);
        logCard.appendChild(row);
      });
    }
    wrap.appendChild(logCard);
    mainBody.appendChild(wrap);
  }

  function render() {
    renderWallet();
    navBtns.forEach((b, id) => b.classList.toggle('is-active', id === activeTab));
    mainBody.replaceChildren();
    if (activeTab === 'market') renderMarket();
    else if (activeTab === 'chat') renderChat();
    else if (activeTab === 'sell') renderSellAndWant();
    else renderConfigAndLogs();
  }

  function close() {
    bg.classList.remove('is-open');
    bg.style.removeProperty('display');
    unbindVp();
    if (syncTimer) { topWin.clearTimeout(syncTimer); syncTimer = 0; }
    try { if (bg.open && typeof bg.close === 'function') bg.close(); } catch (_) {}
  }

  closeBtn.addEventListener('click', close);
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  bg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });

  function open(explicitData = null, initialTab = 'market') {
    apiCfg = loadApiConfig(topWin);
    chatStore = loadChats();
    txLogs = loadLogs();
    refreshSnapshot(explicitData);
    activeTab = navTabs.some(([id]) => id === initialTab) ? initialTab : 'market';
    render();
    try { if (!bg.open && typeof bg.showModal === 'function') bg.showModal(); } catch (_) {}
    bg.classList.add('is-open');
    syncViewportRect();
    bindVp();
    topWin.requestAnimationFrame(syncViewportRect);
    if (syncTimer) topWin.clearTimeout(syncTimer);
    syncTimer = topWin.setTimeout(syncViewportRect, 140);
  }

  return {
    open,
    close,
    refresh(data) { refreshSnapshot(data); if (bg.classList.contains('is-open')) render(); },
    destroy() {
      close();
      topWin.clearTimeout(toastTimer);
      if (ownedHost) ownedHost.remove();
      else bg.remove();
    },
  };
}
