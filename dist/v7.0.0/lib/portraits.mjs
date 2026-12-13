/**
 * 《蛊真人 V7.1.0》全角色 + 方源分阶段/分身立绘统一索引模块 (lib/portraits.mjs)
 * - 72 张终版定稿电影感 WebP 立绘（零内嵌 base64、按需懒加载、自动识别阶段与形态）
 * - 方源本体 8 大时期自动联动 + 7 大分身与伪装独立配图 + 全五域 50+ 人物精准/别名匹配
 * - 无立绘角色一律返回 null，由前端渲染干净的冷白空白占位框
 */

export const FANGYUAN_STAGES = [
  {
    "id": "fy01",
    "label": "青茅山少年",
    "group": "本体八大时期",
    "file": "fy01_qingmaoshan_v2.webp",
    "stages": [
      1,
      2,
      3
    ],
    "note": "一至三转 · 古月山寨重生蛰伏"
  },
  {
    "id": "fy02",
    "label": "商家城黑土",
    "group": "本体八大时期",
    "file": "fy02_heitu_shangcheng.webp",
    "stages": [
      4,
      5,
      6
    ],
    "note": "流浪毁容 · 商家城小兽王与三叉山"
  },
  {
    "id": "fy03",
    "label": "北原常山阴",
    "group": "本体八大时期",
    "file": "fy03_changshanyin.webp",
    "stages": [
      7,
      8
    ],
    "note": "北原狼王伪装 · 英雄大会与王庭之争"
  },
  {
    "id": "fy04",
    "label": "真阳楼六臂天尸王",
    "group": "本体八大时期",
    "file": "fy04_zhenyanglou.webp",
    "stages": [
      9
    ],
    "note": "八十八角真阳楼 · 顶智慧光晕浴血破局"
  },
  {
    "id": "fy05",
    "label": "力道八臂仙僵",
    "group": "本体八大时期",
    "file": "fy05_immortal_zombie_v2.webp",
    "stages": [
      10,
      11
    ],
    "note": "六转仙僵经营 · 狐仙福地与沙黄"
  },
  {
    "id": "fy06",
    "label": "柳贯一 · 逆流河",
    "group": "本体八大时期",
    "file": "fy06_liuguanyi_reverseflow.webp",
    "stages": [
      12,
      13,
      14
    ],
    "note": "至尊仙胎 · 逆流护身印与影宗之主"
  },
  {
    "id": "fy07",
    "label": "至尊仙胎 · 宿命后",
    "group": "本体八大时期",
    "file": "fang_yuan_tianting2_z3zz4.webp",
    "stages": [
      15,
      16
    ],
    "note": "八转大魔 · 粉碎宿命与多分身布局"
  },
  {
    "id": "fy08",
    "label": "炼天魔尊 / 大爱仙尊",
    "group": "本体八大时期",
    "file": "v7_11_liantian_fangyuan_v2.webp",
    "stages": [
      17,
      18
    ],
    "note": "九转炼道尊者 · 疯魔窟成尊与幽天决战"
  }
];

export const FANGYUAN_CLONES = [
  {
    "id": "cl01",
    "name": "何春秋",
    "label": "何春秋 · 宙道分身",
    "group": "七大分身与伪装",
    "file": "cl01_hechunqiu.webp",
    "dao": "宙道",
    "note": "承袭方源原肉身容貌 · 光阴支流"
  },
  {
    "id": "cl02",
    "name": "梦求真",
    "label": "梦求真 · 纯梦求真体",
    "group": "七大分身与伪装",
    "file": "cl02_mengqiuzhen.webp",
    "dao": "梦道",
    "note": "纯梦求真体 · 专探梦境"
  },
  {
    "id": "cl03",
    "name": "吴帅",
    "label": "吴帅 · 龙人奴道分身",
    "group": "七大分身与伪装",
    "file": "cl03_wushuai_v2.webp",
    "dao": "奴道",
    "note": "龙人分身 · 两天联盟盟主"
  },
  {
    "id": "cl04",
    "name": "战部渡",
    "label": "战部渡 · 变化道分身",
    "group": "七大分身与伪装",
    "file": "cl04_zhanbudu.webp",
    "dao": "变化道",
    "note": "兽灾洞天 · 鲜红披风少年"
  },
  {
    "id": "cl05",
    "name": "气海老祖",
    "label": "气海老祖 · 东海气道分身",
    "group": "七大分身与伪装",
    "file": "cl05_qihai_laozu_v2.webp",
    "dao": "气道",
    "note": "东海第一散仙 · 天庭暗棋"
  },
  {
    "id": "cl06",
    "name": "房睇长",
    "label": "房睇长 · 西漠智道分身",
    "group": "七大分身与伪装",
    "file": "cl06_fangtichang.webp",
    "dao": "智道",
    "note": "西漠房家 · 豆神宫执棋"
  },
  {
    "id": "cl07",
    "name": "武遗海",
    "label": "武遗海 · 南疆武家伪装",
    "group": "七大分身与伪装",
    "file": "cl07_wuyihai.webp",
    "dao": "水道",
    "note": "南疆武家二公子马甲"
  }
];

export const CHARACTER_PORTRAITS = {
  "何春秋": {
    "default": "cl01_hechunqiu.webp",
    "aliases": [
      "何春秋（宙道分身）"
    ]
  },
  "梦求真": {
    "default": "cl02_mengqiuzhen.webp",
    "aliases": [
      "纯梦求真体分身"
    ]
  },
  "吴帅": {
    "default": "cl03_wushuai_v2.webp",
    "aliases": [
      "龙人吴帅"
    ]
  },
  "战部渡": {
    "default": "cl04_zhanbudu.webp",
    "aliases": []
  },
  "气海老祖": {
    "default": "cl05_qihai_laozu_v2.webp",
    "aliases": [
      "气海分身"
    ]
  },
  "房睇长": {
    "default": "cl06_fangtichang.webp",
    "aliases": []
  },
  "武遗海": {
    "default": "cl07_wuyihai.webp",
    "aliases": []
  },
  "白凝冰": {
    "default": "bnb02_female_human.webp",
    "aliases": [
      "白云",
      "龙人白凝冰"
    ],
    "variants": [
      {
        "label": "青茅山男身",
        "file": "bnb01_qingmaoshan_male.webp",
        "note": "北冥冰魄体少年期"
      },
      {
        "label": "人族女身",
        "file": "bnb02_female_human.webp",
        "note": "阴阳转身蛊女身期"
      },
      {
        "label": "龙人白凝冰",
        "file": "bnb03_dragonman_female.webp",
        "note": "升仙化龙人期"
      }
    ]
  },
  "黑楼兰": {
    "default": "hll02_female_valkyrie.webp",
    "aliases": [
      "暴熊黑楼兰"
    ],
    "variants": [
      {
        "label": "暴熊伪装",
        "file": "hll01_bear_fat_v2.webp",
        "note": "北原王庭大汗期"
      },
      {
        "label": "大力真武女身",
        "file": "hll02_female_valkyrie.webp",
        "note": "撕开暗渡封印真容"
      }
    ]
  },
  "古月方正": {
    "default": "fz03_zhumobang_v3.webp",
    "aliases": [
      "方正",
      "诛魔榜主方正"
    ],
    "variants": [
      {
        "label": "青茅山少年",
        "file": "fz01_qingmaoshan.webp",
        "note": "甲等资质少年期"
      },
      {
        "label": "仙鹤门精英",
        "file": "fz02_xianhemen.webp",
        "note": "中洲仙鹤门修行期"
      },
      {
        "label": "诛魔榜榜主",
        "file": "fz03_zhumobang_v3.webp",
        "note": "天庭升仙执掌诛魔榜"
      }
    ]
  },
  "铁若男": {
    "default": "ch01_tieruonan.webp",
    "aliases": []
  },
  "商心慈": {
    "default": "ch02_shangxinci.webp",
    "aliases": []
  },
  "凤金煌": {
    "default": "ch03_fengjinhuang.webp",
    "aliases": []
  },
  "凤九歌": {
    "default": "ch04_fengjiuge.webp",
    "aliases": []
  },
  "白兔姑娘": {
    "default": "ch05_white_rabbit.webp",
    "aliases": [
      "白兔",
      "白兔仙子"
    ]
  },
  "黑菟": {
    "default": "ch06_black_rabbit.webp",
    "aliases": [
      "黑兔"
    ]
  },
  "小狐仙": {
    "default": "v6_01_xiaohuxian_v2.webp",
    "aliases": [
      "狐仙地灵"
    ]
  },
  "赵怜云": {
    "default": "v6_02_zhaolianyun.webp",
    "aliases": []
  },
  "马鸿运": {
    "default": "v6_03_mahongyun.webp",
    "aliases": []
  },
  "红莲魔尊": {
    "default": "v7_05_honglian_mozun_v2.webp",
    "aliases": [
      "洪亭",
      "红莲",
      "红莲意志"
    ],
    "variants": [
      {
        "label": "光阴长河重制版",
        "file": "v7_05_honglian_mozun_v2.webp",
        "note": "红瞳披发光阴长河终版"
      },
      {
        "label": "宿命反叛初版",
        "file": "v6_04_honglian_mozun.webp",
        "note": "原著初版立像"
      }
    ]
  },
  "无极魔尊": {
    "default": "v7_03_wuji_mozun_v3.webp",
    "aliases": [
      "无极",
      "无极意志"
    ],
    "variants": [
      {
        "label": "事实浮冰终版",
        "file": "v7_03_wuji_mozun_v3.webp",
        "note": "清冷暗灰眸事实浮冰 v3"
      },
      {
        "label": "冰黑二分初版",
        "file": "v6_05_wuji_mozun.webp",
        "note": "寒冰法则初版"
      }
    ]
  },
  "龙公": {
    "default": "v6_06_longgong_pre.webp",
    "aliases": [
      "天庭龙公"
    ],
    "variants": [
      {
        "label": "三气归来前",
        "file": "v6_06_longgong_pre.webp",
        "note": "天庭护道常态"
      },
      {
        "label": "三气归来后",
        "file": "v6_07_longgong_post.webp",
        "note": "龙御上宾准尊巅峰"
      }
    ]
  },
  "墨瑶": {
    "default": "v6_08_moyao_v2.webp",
    "aliases": [
      "墨瑶假意",
      "墨瑶仙子"
    ]
  },
  "元始仙尊": {
    "default": "v7_01_yuanshi_xianzun.webp",
    "aliases": [
      "元始"
    ]
  },
  "星宿仙尊": {
    "default": "v7_02_xingxiu_xianzun.webp",
    "aliases": [
      "星宿"
    ]
  },
  "狂蛮魔尊": {
    "default": "v7_04_kuangman_mozun_v2.webp",
    "aliases": [
      "狂蛮"
    ]
  },
  "元莲仙尊": {
    "default": "v7_06_yuanlian_xianzun.webp",
    "aliases": [
      "元莲"
    ]
  },
  "盗天魔尊": {
    "default": "v7_07_daotian_mozun.webp",
    "aliases": [
      "盗天",
      "本杰孙"
    ]
  },
  "巨阳仙尊": {
    "default": "v7_08_juyang_xianzun.webp",
    "aliases": [
      "巨阳"
    ]
  },
  "幽魂魔尊": {
    "default": "v7_09_youhun_mozun.webp",
    "aliases": [
      "幽魂"
    ]
  },
  "乐土仙尊": {
    "default": "v7_10_letu_xianzun.webp",
    "aliases": [
      "乐土"
    ]
  },
  "薄青": {
    "default": "v8_01_boqing.webp",
    "aliases": []
  },
  "秦百胜": {
    "default": "v8_02_qinbaisheng.webp",
    "aliases": []
  },
  "紫山真君": {
    "default": "v8_03_zishan_zhenjun.webp",
    "aliases": []
  },
  "影无邪": {
    "default": "v8_04_yingwuxie.webp",
    "aliases": []
  },
  "七星子": {
    "default": "v8_05_qixingzi.webp",
    "aliases": []
  },
  "炼九生": {
    "default": "v8_06_lianjiusheng.webp",
    "aliases": []
  },
  "砚石老人": {
    "default": "v8_07_yanshi_laoren.webp",
    "aliases": []
  },
  "宋紫星": {
    "default": "v8_08_songzixing_v4.webp",
    "aliases": [
      "血龙宋紫星"
    ]
  },
  "姜钰仙子": {
    "default": "v8_09_jiangyu_xianzi_v2.webp",
    "aliases": [
      "姜钰"
    ]
  },
  "余木蠢": {
    "default": "v8_10_yumuchun.webp",
    "aliases": []
  },
  "天鹤上人": {
    "default": "v9_01_tianhe_shangren.webp",
    "aliases": []
  },
  "古月青书": {
    "default": "v9_03_guyue_qingshu.webp",
    "aliases": [
      "青书"
    ]
  },
  "铁血冷": {
    "default": "v9_04_tiexueleng.webp",
    "aliases": []
  },
  "古月一代": {
    "default": "v9_05_guyue_yidai.webp",
    "aliases": [
      "一代族长",
      "血鬼尸"
    ]
  },
  "商燕飞": {
    "default": "v9_06_shangyanfei.webp",
    "aliases": []
  },
  "巨开碑": {
    "default": "v9_07_jukaibei.webp",
    "aliases": []
  },
  "素手医师": {
    "default": "v9_08_chenjiu_sushou.webp",
    "aliases": [
      "陈九",
      "素手医师陈九"
    ]
  },
  "狐魅儿": {
    "default": "v9_09_humeier_v2.webp",
    "aliases": []
  },
  "鹤风扬": {
    "default": "v9_10_hefengyang_v2.webp",
    "aliases": []
  },
  "白晴仙子": {
    "default": "v9_11_baiqing_xianzi.webp",
    "aliases": [
      "白晴"
    ]
  },
  "葛谣": {
    "default": "v9_12_geyao_v2.webp",
    "aliases": []
  },
  "太白云生": {
    "default": "v9_13_taibai_yunsheng.webp",
    "aliases": [
      "老白"
    ]
  },
  "东方长凡": {
    "default": "v9_14_dongfang_changfan.webp",
    "aliases": []
  },
  "琅琊地灵": {
    "default": "v9_15_langya_baimao.webp",
    "aliases": [
      "白毛地灵",
      "黑毛地灵",
      "琅琊白毛地灵",
      "琅琊黑毛地灵",
      "长毛老祖"
    ],
    "variants": [
      {
        "label": "白毛地灵",
        "file": "v9_15_langya_baimao.webp",
        "note": "初登场执念 · 云烟茶老顽童"
      },
      {
        "label": "黑毛地灵",
        "file": "v9_16_langya_heimao.webp",
        "note": "大毛民主义雷霆魔神"
      }
    ]
  }
};

function portraitUrl(baseUrl, file) {
  const b = String(baseUrl || './').replace(/\/?$/, '/');
  return b + 'assets/portraits/' + file;
}

function parseStageNum(sd) {
  const raw = String((sd && sd.剧情阶段 && sd.剧情阶段.当前阶段) || '');
  const m = raw.match(/(?:^|[^0-9])(0?[1-9]|1[0-8])(?:[^0-9]|$)/);
  if (m) return parseInt(m[1], 10);
  const hints = [
    [1, '重生蛰伏'], [2, '传承兽潮'], [3, '青茅山'], [4, '南疆漂泊'], [5, '商家城'], [6, '三叉山'],
    [7, '北原'], [8, '王庭'], [9, '升仙化僵'], [10, '仙僵经营'], [11, '百年盛会'], [12, '义天山'],
    [13, '至尊经营'], [14, '大时代'], [15, '宿命'], [16, '气海'], [17, '疯魔窟'], [18, '幽天'],
  ];
  for (const [n, kw] of hints) {
    if (raw.includes(kw)) return n;
  }
  return 0;
}

/**
 * 按当前存档自动解析方源对应时期立绘（支持方源线主视觉与原创线 NPC 方源动态）
 */
export function resolveFangYuanStagePortrait(baseUrl, sd, overrideAlias = '') {
  const id = (sd && sd.身份) || {};
  const cult = (sd && sd.修为) || {};
  const fyLine = (sd && sd.方源线) || {};
  const alias = String(overrideAlias || id.化名 || '').trim();
  const bodyType = String((fyLine.仙窍与身躯 && fyLine.仙窍与身躯.身躯) || id.体质 || '');
  const life = String(cult.生命层次 || '');
  const realm = String(cult.境界 || '');
  const stageNum = parseStageNum(sd);

  // 若明确使用某分身/马甲化名，优先匹配对应伪装立绘
  const cloneMatch = FANGYUAN_CLONES.find((c) => alias && (alias.includes(c.name) || c.name.includes(alias)));
  if (cloneMatch) {
    return {
      id: cloneMatch.id,
      label: cloneMatch.label,
      src: portraitUrl(baseUrl, cloneMatch.file),
      file: cloneMatch.file,
      stages: FANGYUAN_STAGES.map((s) => ({ ...s, src: portraitUrl(baseUrl, s.file) })),
      clones: FANGYUAN_CLONES.map((c) => ({ ...c, src: portraitUrl(baseUrl, c.file) })),
    };
  }

  let picked = FANGYUAN_STAGES[0];
  if (realm.includes('九转') || life.includes('尊者') || /炼天|大爱/.test(alias) || stageNum >= 17) {
    picked = FANGYUAN_STAGES[7]; // 炼天魔尊/大爱仙尊
  } else if (stageNum >= 15) {
    picked = FANGYUAN_STAGES[6]; // 宿命大战后至尊仙胎
  } else if (/柳贯一/.test(alias) || stageNum >= 12) {
    picked = FANGYUAN_STAGES[5]; // 至尊仙胎·柳贯一
  } else if (/八臂|沙黄/.test(alias) || /仙僵/.test(life + bodyType) || stageNum === 10 || stageNum === 11) {
    picked = FANGYUAN_STAGES[4]; // 力道八臂仙僵
  } else if (/真阳楼|六臂天尸/.test(alias) || stageNum === 9) {
    picked = FANGYUAN_STAGES[3]; // 真阳楼六臂天尸王
  } else if (/常山阴|狼王/.test(alias) || stageNum === 7 || stageNum === 8) {
    picked = FANGYUAN_STAGES[2]; // 北原常山阴
  } else if (/黑土|小兽王|方正/.test(alias) || (stageNum >= 4 && stageNum <= 6)) {
    picked = FANGYUAN_STAGES[1]; // 商家城黑土
  } else {
    picked = FANGYUAN_STAGES[0]; // 青茅山少年
  }

  return {
    id: picked.id,
    label: picked.label,
    src: portraitUrl(baseUrl, picked.file),
    file: picked.file,
    stages: FANGYUAN_STAGES.map((s) => ({ ...s, src: portraitUrl(baseUrl, s.file) })),
    clones: FANGYUAN_CLONES.map((c) => ({ ...c, src: portraitUrl(baseUrl, c.file) })),
  };
}

/**
 * 解析任意角色/NPC/分身的立绘；若无立绘返回 null（用于渲染冷白空白占位图）
 * @param {string} baseUrl
 * @param {string} name
 * @param {{ sd?: object, extraText?: string }} ctx
 */
export function resolveCharacterPortrait(baseUrl, name, ctx = {}) {
  const rawName = String(name || '').trim();
  if (!rawName) return null;
  const extra = String((ctx && ctx.extraText) || '');
  const sd = (ctx && ctx.sd) || null;
  const stageNum = parseStageNum(sd);

  // 1. 方源本人特殊联动（含暗线 NPC 方源动态）
  if (/^(?:古月方源|方源|大爱仙尊|炼天魔尊)$/.test(rawName)) {
    const fy = resolveFangYuanStagePortrait(baseUrl, sd, extra);
    return { src: fy.src, label: fy.label, canonical: '古月方源' };
  }

  // 2. 精确与别名匹配
  let canonical = '';
  let spec = CHARACTER_PORTRAITS[rawName] || null;
  if (spec) {
    canonical = rawName;
  } else {
    for (const [key, entry] of Object.entries(CHARACTER_PORTRAITS)) {
      if (rawName.includes(key) || (entry.aliases || []).some((a) => rawName === a || rawName.includes(a))) {
        canonical = key;
        spec = entry;
        break;
      }
    }
  }
  if (!spec) return null;

  let file = spec.default;
  let label = canonical;
  const hint = rawName + ' ' + extra;

  if (canonical === '白凝冰') {
    if (/龙人|龙角|龙鳞/.test(hint) || stageNum >= 13) {
      file = 'bnb03_dragonman_female.webp'; label = '龙人白凝冰';
    } else if (/男身|少年|青茅山/.test(hint) || (stageNum >= 1 && stageNum <= 3 && !/女身/.test(hint))) {
      file = 'bnb01_qingmaoshan_male.webp'; label = '青茅山男白凝冰';
    } else {
      file = 'bnb02_female_human.webp'; label = '女白凝冰';
    }
  } else if (canonical === '黑楼兰') {
    if (/暴熊|肥胖|大汗|男装/.test(hint) || (stageNum >= 7 && stageNum <= 8 && !/女身|真容/.test(hint))) {
      file = 'hll01_bear_fat_v2.webp'; label = '暴熊黑楼兰';
    } else {
      file = 'hll02_female_valkyrie.webp'; label = '女身黑楼兰';
    }
  } else if (canonical === '古月方正') {
    if (/青茅山|少年/.test(hint) || (stageNum >= 1 && stageNum <= 3)) {
      file = 'fz01_qingmaoshan.webp'; label = '青茅山方正';
    } else if (/仙鹤门|精英弟子/.test(hint) || (stageNum >= 4 && stageNum <= 14 && !/诛魔榜/.test(hint))) {
      file = 'fz02_xianhemen.webp'; label = '仙鹤门方正';
    } else {
      file = 'fz03_zhumobang_v3.webp'; label = '诛魔榜榜主方正';
    }
  } else if (canonical === '琅琊地灵') {
    if (/黑毛/.test(hint) || (stageNum >= 12 && !/白毛/.test(hint))) {
      file = 'v9_16_langya_heimao.webp'; label = '琅琊黑毛地灵';
    } else {
      file = 'v9_15_langya_baimao.webp'; label = '琅琊白毛地灵';
    }
  } else if (canonical === '龙公') {
    if (/三气归来后|龙御上宾|爆发/.test(hint) || stageNum >= 15) {
      file = 'v6_07_longgong_post.webp'; label = '龙公 · 三气归来后';
    } else {
      file = 'v6_06_longgong_pre.webp'; label = '龙公 · 三气归来前';
    }
  }

  return {
    src: portraitUrl(baseUrl, file),
    label,
    canonical,
    variants: (spec.variants || []).map((v) => ({ ...v, src: portraitUrl(baseUrl, v.file) })),
  };
}
