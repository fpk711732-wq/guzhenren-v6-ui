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
  ['feed', '喂养食料'],
  ['material', '仙材奇物'],
  ['gu', '蛊虫交易'],
  ['beast', '荒兽与委托'],
];

const CURATED_STALLS = [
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
    desc: '内含六转秋水仙露、百年百花灵蜜与月兰花精，适合木道、光道、水宙等流派蛊虫定期喂养。',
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
    desc: '自光阴长河支流钓获的上古年兽，战力堪比七转蛊仙，投入仙窍可大幅滋生宙道道痕（需备足宙道食料）。',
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

async function callTreasureLlm(topWin, cfg, messages) {
  // 离线预览测试钩子（仅在 harness.html 注入时生效）
  if (topWin && typeof topWin.__GZ_V7_MOCK_BHT_LLM__ === 'function') {
    return await topWin.__GZ_V7_MOCK_BHT_LLM__(messages, cfg);
  }

  if (cfg.apiMode === 'custom') {
    const urlBase = cleanLine(cfg.baseUrl).replace(/\/+$/, '');
    const key = String(cfg.apiKey || '').trim();
    const model = cleanLine(cfg.model);
    if (!urlBase || !key || !model) {
      throw new Error('独立 API 尚未填全（请先到「设置」页填写接口地址、API Key 和模型名，或切为「复用酒馆当前 API」）。');
    }
    const endpoint = /\/chat\/completions$/i.test(urlBase) ? urlBase : `${urlBase}/chat/completions`;
    const ctrl = new AbortController();
    const timer = topWin.setTimeout(() => ctrl.abort(), 35000);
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
          max_tokens: 420,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`API 返回 HTTP ${res.status}${errTxt ? '：' + errTxt.slice(0, 120) : ''}`);
      }
      const json = await res.json();
      const content = json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
      if (!content) throw new Error('接口返回内容为空，请检查模型名是否受支持。');
      return String(content).trim();
    } catch (err) {
      if (err && err.name === 'AbortError') throw new Error('宝黄天独立 API 响应超时（35 秒），请检查网络或中转地址。');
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
  const raw = String(replyText || '');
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

function buildFeedRecommendations(sd) {
  const gus = records(sd && sd.持有蛊虫);
  if (!gus.length) return [];
  const recs = [];
  const seen = new Set();
  gus.forEach((g) => {
    const val = (g.value && typeof g.value === 'object') ? g.value : {};
    const rank = String(val.转数 || '');
    const dao = String(val.道系 || val.流派 || '通用');
    const cost = String(val.代价 || val.能力 || '');
    const isImm = /[六七八九]转/.test(rank) || /仙蛊/.test(String(val.类型 || ''));
    let feedName = '';
    if (/喂食([^，。；\n]{2,12})/.test(cost)) {
      feedName = cost.match(/喂食([^，。；\n]{2,12})/)[1].trim();
    } else if (/春秋蝉/.test(g.key)) {
      feedName = '光阴河水精粹（春秋蝉专用）';
    } else if (/月光|小光/.test(g.key)) {
      feedName = '上品月兰花瓣（百斤装）';
    } else if (/酒虫/.test(g.key)) {
      feedName = '陈年四味灵酒（十坛）';
    } else if (/冰|雪/.test(dao + g.key)) {
      feedName = isImm ? '太古万年寒冰晶' : '寒玉冰髓';
    } else if (/力|血|骨/.test(dao + g.key)) {
      feedName = isImm ? '荒兽心头精血（特选）' : '猛兽鲜血与筋骨粉';
    } else if (/魂/.test(dao + g.key)) {
      feedName = isImm ? '千年幽魂晶核' : '凝魂香木';
    } else if (isImm) {
      feedName = `${dao}六转灵材食料包（供${g.key}）`;
    } else {
      return;
    }
    if (seen.has(feedName)) return;
    seen.add(feedName);
    recs.push({
      id: 'feed-rec-' + recs.length + '-' + g.key,
      cat: 'feed',
      name: feedName,
      rank: isImm ? `${rank || '六转'}·专属喂养食料` : '凡蛊定向食料',
      dao,
      price: isImm ? (/[七八九]转/.test(rank) ? 14 : 7) : 1,
      currency: isImm ? '仙元石' : '仙元石',
      light: isImm ? '宝光二丈一尺' : '宝光六尺',
      lightPct: isImm ? 48 : 22,
      seller: '食道货栈·百味神念',
      persona: '专做仙蛊食料生意的精明货商，深知蛊仙喂蛊耽误不得，小刀可让一两成，量大更优惠。',
      desc: `根据你空窍现持「${g.key}（${rank || '—'}·${dao}）」智能匹配的喂养食料，拍下即由宝黄天灵直交入窍。`,
      mode: 'buy',
      matchedGu: g.key,
    });
  });
  return recs.slice(0, 4);
}

function offlineSellerReply(stall, userText, currentPrice) {
  const txt = String(userText || '');
  const isSell = stall.mode === 'sell';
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

  function getAllStalls() {
    const feedRecs = buildFeedRecommendations(curData);
    return [...dynamicStalls, ...feedRecs, ...CURATED_STALLS];
  }

  function getChatSession(stall) {
    if (!chatStore[stall.id]) {
      const greeting = stall.mode === 'sell'
        ? `「阁下挂出的『${stall.name}』（${stall.light}）宝光不错，在下愿出 ${stall.price} 块${stall.currency} 收下，不知阁下意下如何？」`
        : `「阁下神念驻足，可是看上了这桩『${stall.name}』？${stall.light}货真价实，开价 ${stall.price} 块${stall.currency}，诚心要的话可报个实价，或拿仙材抵扣。」`;
      chatStore[stall.id] = {
        stall,
        agreedPrice: stall.price,
        currency: stall.currency || '仙元石',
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
    if (apiCfg.apiMode === 'offline') {
      toast('当前为离线集市模式；请到「API与账单」配置独立 API 或切换酒馆 API 以实时刷新新摊位。');
      return;
    }
    marketBusy = true;
    render();
    try {
      const cult = curData.修为 || {};
      const gus = records(curData.持有蛊虫).map((g) => g.key).slice(0, 8).join('、') || '未登记';
      const prompt = [
        {
          role: 'system',
          content: '你是《蛊真人》宝黄天集市生成器。只输出一个合法 JSON 数组，包含 4 个对象，禁止输出多余文字或 markdown 代码块。每个对象必须含字段：name(商品名), cat(gu/material/feed/beast), rank(如六转/七转仙材), dao(流派), price(整数), currency("仙元石"), light(如"宝光三丈二尺"), seller(匿名神念代号), persona(一句话卖家性格), desc(40字内原著风描述)。',
        },
        {
          role: 'user',
          content: `当前买家修为：${cult.境界 || '六转'}；持有蛊虫：${gus}；检索意向：${searchQuery || (activeCat === 'all' ? '综合仙材、喂养食料与蛊虫' : activeCat)}。请生成 4 个贴合《蛊真人》原著物价与设定的宝黄天新摊位。`,
        },
      ];
      const raw = await callTreasureLlm(topWin, apiCfg, prompt);
      const m = String(raw || '').match(/\[[\s\S]*\]/);
      if (!m) throw new Error('模型未返回有效 JSON 摊位数组');
      const arr = JSON.parse(m[0]);
      if (!Array.isArray(arr) || !arr.length) throw new Error('摊位数组为空');
      dynamicStalls = arr.slice(0, 4).map((it, idx) => ({
        id: 'dyn-' + Date.now() + '-' + idx,
        cat: ['gu', 'material', 'feed', 'beast'].includes(it.cat) ? it.cat : 'material',
        name: cleanLine(it.name) || '神秘仙材',
        rank: cleanLine(it.rank) || '六转',
        dao: cleanLine(it.dao) || '综合',
        guType: /仙蛊/.test(String(it.name) + String(it.rank)) ? '仙蛊' : '凡蛊',
        price: Math.max(1, Math.round(Number(it.price) || 12)),
        currency: it.currency === '元石' ? '元石' : '仙元石',
        light: cleanLine(it.light) || '宝光二丈五尺',
        lightPct: Math.min(98, Math.max(20, Math.round((Number(it.price) || 12) * 1.8))),
        seller: cleanLine(it.seller) || '匿迹神念',
        persona: cleanLine(it.persona) || '精明务实，讲究以物易物或现石交割。',
        desc: cleanLine(it.desc) || '宝黄天新现奇珍。',
        mode: 'buy',
      }));
      toast(`宝黄天灵感应到 ${dynamicStalls.length} 处新宝光摊位！`);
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
        const isSell = activeStall.mode === 'sell';
        const sysPrompt = isSell
          ? `你正在《蛊真人》的「宝黄天」中扮演一位匿名蛊仙买家「${activeStall.seller}」（性格：${activeStall.persona}），正在通过神念向卖家（用户）砍价收购「${activeStall.name}」（${activeStall.light}，描述：${activeStall.desc}，当前议价：${sess.agreedPrice} ${sess.currency}）。严守原著宝黄天匿名规矩，每次只用 2~4 句古风口语回应，禁止泄露现代术语；最后另起一行严格附上标签 [[OFFER:数字|${sess.currency}|议价中或已谈妥或崩盘]]。`
          : `你正在《蛊真人》的「宝黄天」中扮演匿名蛊仙摊主「${activeStall.seller}」（性格：${activeStall.persona}），出售「${activeStall.name}」（${activeStall.rank}，${activeStall.light}，原开价 ${activeStall.price} ${sess.currency}，当前议价 ${sess.agreedPrice} ${sess.currency}，描述：${activeStall.desc}）。买家仓中可抵价材料：${mats}。严守原著宝黄天规矩（宝光高低由天灵定夺作不得假，但卖家可吹嘘稀缺度、可接受合理砍价或材料抵扣）。每次仅用 2~4 句干练口语回复，最后另起一行严格附上标签 [[OFFER:当前最新报价整数|${sess.currency}|议价中或已谈妥或崩盘]]。`;
        const history = sess.messages.slice(-10).map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.text,
        }));
        const raw = await callTreasureLlm(topWin, apiCfg, [{ role: 'system', content: sysPrompt }, ...history]);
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

  async function settleDeal(stall, finalPrice, currency, barterMatKey = '') {
    const price = Math.max(0, Math.round(Number(finalPrice) || 0));
    const isSell = stall.mode === 'sell';
    const curKey = currency === '元石' ? '元石' : '仙元石';

    const res = curData.资源 || {};
    const curBal = Number(res[curKey] ?? 0) || 0;
    if (!isSell && curBal < price) {
      toast(`${curKey}不足（当前 ${curBal}，需 ${price}）；可继续砍价、用材料抵扣或调整成交价。`, true);
      return;
    }

    const result = await mutateMvuStatData(topWin, (sd) => {
      if (!sd.资源 || typeof sd.资源 !== 'object') sd.资源 = { 元石: 0, 仙元石: 0, 材料: {}, 财货: {} };
      if (!sd.资源.材料 || typeof sd.资源.材料 !== 'object') sd.资源.材料 = {};
      if (!sd.持有蛊虫 || typeof sd.持有蛊虫 !== 'object') sd.持有蛊虫 = {};

      const nowBal = Number(sd.资源[curKey] ?? 0) || 0;
      if (isSell) {
        sd.资源[curKey] = Math.max(0, nowBal + price);
        if (stall.sellSourceKey && Object.prototype.hasOwnProperty.call(sd.资源.材料, stall.sellSourceKey)) {
          delete sd.资源.材料[stall.sellSourceKey];
        }
      } else {
        sd.资源[curKey] = Math.max(0, nowBal - price);
        if (barterMatKey && Object.prototype.hasOwnProperty.call(sd.资源.材料, barterMatKey)) {
          delete sd.资源.材料[barterMatKey];
        }
        if (stall.cat === 'gu') {
          sd.持有蛊虫[stall.name] = {
            转数: (String(stall.rank || '').match(/[一二三四五六七八九]转/) || ['六转'])[0],
            道系: stall.dao || '综合',
            类型: stall.guType || (/仙蛊/.test(stall.name + stall.rank) ? '仙蛊' : '凡蛊'),
            定位: '宝黄天购得',
            状态: '活跃',
            能力: stall.desc || '宝黄天交割入窍',
            代价: '按蛊性定期喂养',
            来源: '宝黄天交割',
            存放: '仙窍',
          };
        } else {
          const prevVal = sd.资源.材料[stall.name];
          sd.资源.材料[stall.name] = prevVal ? `${prevVal} + 新购1份` : `1份（${stall.rank || '宝黄天交割'}）`;
        }
      }
    }, { fallbackData: curData });

    const barterTxt = barterMatKey ? `（另以「${barterMatKey}」抵价）` : '';
    const note = isSell
      ? `[宝黄天交割] 我在宝黄天将「${stall.name}」卖予匿名神念「${stall.seller}」，经天灵交割净得 ${price} 块${curKey}。`
      : `[宝黄天交割] 我耗费神念在宝黄天与「${stall.seller}」议价成交，支付 ${price} 块${curKey}${barterTxt}，购得「${stall.name}」（${stall.light}）并由天灵直交入窍。`;
    lastDealSummary = note;

    txLogs.unshift({
      id: 'tx-' + Date.now(),
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      mode: isSell ? '卖出' : '买入',
      item: stall.name,
      price: `${price} ${curKey}`,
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

    // 搜索 + 神念刷新
    const topTools = el('div', 'gz-bht-search-row');
    const sIn = el('input', 'gz-cr-input-rect');
    sIn.type = 'text';
    sIn.value = searchQuery;
    sIn.placeholder = '搜蛊虫、仙材、食料或流派…';
    sIn.addEventListener('input', () => { searchQuery = sIn.value; renderMarketList(listBox); });
    const refBtn = el('button', 'gz-btn is-gold', marketBusy ? '感应中…' : '神念刷新');
    refBtn.type = 'button';
    refBtn.disabled = marketBusy;
    refBtn.addEventListener('click', refreshAiStalls);
    topTools.appendChild(sIn);
    topTools.appendChild(refBtn);
    wrap.appendChild(topTools);

    // 分类胶囊
    const catRow = el('div', 'gz-bht-cats');
    CAT_LIST.forEach(([cid, clbl]) => {
      const b = el('button', 'gz-gu-check-pill' + (activeCat === cid ? ' is-picked' : ''), clbl);
      b.type = 'button';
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
    const stalls = getAllStalls().filter((st) => {
      if (activeCat !== 'all' && st.cat !== activeCat) return false;
      if (!q) return true;
      return `${st.name} ${st.rank} ${st.dao} ${st.desc} ${st.seller}`.toLowerCase().includes(q);
    });
    if (!stalls.length) {
      const emp = el('div', 'gz-bht-card');
      emp.appendChild(el('strong', '', '暂未搜到对应宝光'));
      emp.appendChild(el('div', 'gz-sub', '可点右上角「神念刷新」让宝黄天生成对应摊位，或切到「挂摊求购」发布求购神念。'));
      listBox.appendChild(emp);
      return;
    }
    stalls.forEach((st) => {
      const card = el('article', 'gz-bht-card');
      const head = el('div', 'gz-bht-card-head');
      const titleBox = el('div');
      titleBox.appendChild(el('strong', '', st.name));
      titleBox.appendChild(el('div', 'gz-sub', `${st.rank} · ${st.seller}`));
      const priceTag = el('span', 'gz-bht-price', `${st.price} ${st.currency}`);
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
      if (st.matchedGu) lightRow.appendChild(el('span', 'gz-pill-tag is-red', `适配 ${st.matchedGu}`));
      card.appendChild(lightRow);

      card.appendChild(el('div', 'gz-sub', st.desc));

      const foot = el('div', 'gz-bht-card-foot');
      foot.appendChild(el('span', 'gz-sub', '天灵验光 · 匿迹议价'));
      const goBtn = el('button', 'gz-btn is-black', '神念议价 ›');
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

    // 实时成交区（用户可微调谈妥价 + 选抵价材料 + 天灵交割）
    const dealBar = el('div', 'gz-bht-deal-bar');
    const priceIn = el('input', 'gz-cr-input-rect');
    priceIn.type = 'number';
    priceIn.min = '0';
    priceIn.value = String(sess.agreedPrice);
    priceIn.style.width = '84px';
    priceIn.addEventListener('input', () => { sess.agreedPrice = Math.max(0, Number(priceIn.value) || 0); });
    const unitLbl = el('span', 'gz-gold-txt', sess.currency);

    let barterSel = null;
    const mats = records(curData.资源 && curData.资源.材料);
    if (activeStall.mode !== 'sell' && mats.length) {
      barterSel = el('select', 'gz-cr-select');
      barterSel.style.maxWidth = '130px';
      const opt0 = doc.createElement('option'); opt0.value = ''; opt0.textContent = '不抵材料';
      barterSel.appendChild(opt0);
      mats.forEach((m) => {
        const o = doc.createElement('option');
        o.value = m.key;
        o.textContent = `抵:${m.key}`;
        barterSel.appendChild(o);
      });
    }

    const dealBtn = el('button', 'gz-btn is-red', activeStall.mode === 'sell' ? '收款交割' : '确认成交 · 交割');
    dealBtn.type = 'button';
    dealBtn.style.minHeight = '30px';
    dealBtn.style.marginLeft = 'auto';
    dealBtn.addEventListener('click', () => settleDeal(activeStall, priceIn.value, sess.currency, barterSel ? barterSel.value : ''));

    dealBar.appendChild(el('span', 'gz-sub', '谈妥价'));
    dealBar.appendChild(priceIn);
    dealBar.appendChild(unitLbl);
    if (barterSel) dealBar.appendChild(barterSel);
    dealBar.appendChild(dealBtn);
    header.appendChild(dealBar);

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
    const chips = activeStall.mode === 'sell'
      ? ['「再加两成仙元石」', '「此货宝光足秤，不二价」', '「成交，过账吧」']
      : ['「再降三成仙元石」', '「验看宝光与成色」', '「拿我仓中仙材抵价」', '「就按此价成交」'];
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
    wantCard.appendChild(el('strong', '', '发布求购神念（寻指定蛊虫 / 仙材 / 喂养食料）'));
    const wantIn = el('input', 'gz-cr-input-rect'); wantIn.placeholder = '求购目标（如：七转剑道仙材 / 魂道喂养食料）';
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
        ]);
        testOut.textContent = `连通成功！回应：${String(reply).slice(0, 40)}`;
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
