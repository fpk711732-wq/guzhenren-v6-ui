/**
 * 《蛊真人 V7.1.0》MVU 变量安全读写桥接模块 (lib/mvu-bridge.mjs)
 * - 统一封装 MagVarUpdate (Mvu.getMvuData / Mvu.replaceMvuData) 与 TavernHelper 变量兜底
 * - 支持离线预览 Harness (topWin.__GZ_V6_MOCK_DATA__) 无缝本地回写
 * - 每次写回成功后自动广播 'gz-v7-state-updated' 事件，驱动大命簿与全部楼内状态栏同步重绘
 */

function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  try {
    if (typeof structuredClone === 'function') return structuredClone(obj);
  } catch (_) {}
  return JSON.parse(JSON.stringify(obj));
}

export function getLatestMessageId(topWin) {
  try {
    if (topWin && typeof topWin.getLastMessageId === 'function') {
      const id = topWin.getLastMessageId();
      if (id !== null && id !== undefined) return id;
    }
  } catch (_) {}
  try {
    if (typeof window !== 'undefined' && typeof window.getLastMessageId === 'function') {
      const id = window.getLastMessageId();
      if (id !== null && id !== undefined) return id;
    }
  } catch (_) {}
  return 'latest';
}

function resolveMvu(topWin) {
  if (topWin && topWin.Mvu && typeof topWin.Mvu.getMvuData === 'function') return topWin.Mvu;
  if (typeof window !== 'undefined' && window.Mvu && typeof window.Mvu.getMvuData === 'function') return window.Mvu;
  return null;
}

export function readMvuSnapshot(topWin, preferredMsgId = null) {
  const mvu = resolveMvu(topWin);
  const targetId = (preferredMsgId !== null && preferredMsgId !== undefined)
    ? preferredMsgId
    : getLatestMessageId(topWin);

  if (mvu) {
    for (const idCandidate of [targetId, 'latest']) {
      try {
        const pack = mvu.getMvuData({ type: 'message', message_id: idCandidate });
        if (pack && pack.stat_data && typeof pack.stat_data === 'object') {
          return { statData: pack.stat_data, pack, messageId: idCandidate, source: 'mvu' };
        }
      } catch (_) {}
    }
  }

  const getVars = (topWin && typeof topWin.getVariables === 'function' && topWin.getVariables)
    || (typeof window !== 'undefined' && typeof window.getVariables === 'function' && window.getVariables)
    || null;
  if (getVars) {
    try {
      const vars = getVars({ type: 'message', message_id: targetId });
      if (vars && vars.stat_data && typeof vars.stat_data === 'object') {
        return { statData: vars.stat_data, pack: vars, messageId: targetId, source: 'variables' };
      }
    } catch (_) {}
  }

  if (topWin && topWin.__GZ_V6_MOCK_DATA__ && typeof topWin.__GZ_V6_MOCK_DATA__ === 'object') {
    return {
      statData: topWin.__GZ_V6_MOCK_DATA__,
      pack: { stat_data: topWin.__GZ_V6_MOCK_DATA__ },
      messageId: targetId,
      source: 'mock',
    };
  }

  return { statData: null, pack: null, messageId: targetId, source: 'none' };
}

export function broadcastStateUpdated(topWin, nextStatData) {
  if (!topWin) return;
  try {
    topWin.dispatchEvent(new topWin.CustomEvent('gz-v7-state-updated', { detail: nextStatData }));
  } catch (_) {}
  try {
    if (topWin.__GZ_V6_PANEL__ && typeof topWin.__GZ_V6_PANEL__.refresh === 'function') {
      topWin.__GZ_V6_PANEL__.refresh({ data: nextStatData });
    }
  } catch (_) {}
}

/**
 * 安全写入 MVU stat_data：
 * @param {Window} topWin
 * @param {(statData: object) => (void|boolean)} mutatorFn - 就地修改 statData；若返回 false 则取消写入
 * @param {{ messageId?: number|string|null, fallbackData?: object|null }} opts
 * @returns {Promise<{ ok: boolean, mode: string, statData: object|null, error?: string }>}
 */
export async function mutateMvuStatData(topWin, mutatorFn, opts = {}) {
  const mvu = resolveMvu(topWin);
  const snap = readMvuSnapshot(topWin, opts.messageId ?? null);

  // 1. 真实 MVU 写回（优先使用 Mvu.replaceMvuData）
  if (mvu && snap.source === 'mvu' && snap.pack) {
    const clonedPack = deepClone(snap.pack);
    if (!clonedPack.stat_data || typeof clonedPack.stat_data !== 'object') clonedPack.stat_data = {};
    const keep = mutatorFn(clonedPack.stat_data);
    if (keep === false) return { ok: false, mode: 'cancelled', statData: snap.statData };
    if (typeof mvu.replaceMvuData === 'function') {
      try {
        await mvu.replaceMvuData(clonedPack, { type: 'message', message_id: snap.messageId });
        broadcastStateUpdated(topWin, clonedPack.stat_data);
        return { ok: true, mode: 'mvu', statData: clonedPack.stat_data };
      } catch (err) {
        return { ok: false, mode: 'mvu_error', statData: snap.statData, error: String(err && err.message || err) };
      }
    }
  }

  // 2. TavernHelper replaceVariables 兜底
  const replaceVars = (topWin && typeof topWin.replaceVariables === 'function' && topWin.replaceVariables)
    || (typeof window !== 'undefined' && typeof window.replaceVariables === 'function' && window.replaceVariables)
    || null;
  if (replaceVars && snap.pack) {
    const clonedPack = deepClone(snap.pack);
    if (!clonedPack.stat_data || typeof clonedPack.stat_data !== 'object') clonedPack.stat_data = {};
    const keep = mutatorFn(clonedPack.stat_data);
    if (keep === false) return { ok: false, mode: 'cancelled', statData: snap.statData };
    try {
      await replaceVars(clonedPack, { type: 'message', message_id: snap.messageId });
      broadcastStateUpdated(topWin, clonedPack.stat_data);
      return { ok: true, mode: 'variables', statData: clonedPack.stat_data };
    } catch (err) {
      return { ok: false, mode: 'variables_error', statData: snap.statData, error: String(err && err.message || err) };
    }
  }

  // 3. 离线测试环境回写 __GZ_V6_MOCK_DATA__（或内存回退数据）
  const baseData = (topWin && topWin.__GZ_V6_MOCK_DATA__) || opts.fallbackData;
  if (baseData && typeof baseData === 'object') {
    const cloned = deepClone(baseData);
    const keep = mutatorFn(cloned);
    if (keep === false) return { ok: false, mode: 'cancelled', statData: baseData };
    if (topWin && topWin.__GZ_V6_MOCK_DATA__) {
      topWin.__GZ_V6_MOCK_DATA__ = cloned;
      broadcastStateUpdated(topWin, cloned);
      return { ok: true, mode: 'mock', statData: cloned };
    }
    return {
      ok: false,
      mode: 'readonly',
      statData: cloned,
      error: '当前未检测到可写的 MVU 变量实例（可能正处于离线预览或未初始化首楼变量），已生成变更摘要，可发送回主聊天由 AI 记账。',
    };
  }

  return {
    ok: false,
    mode: 'unavailable',
    statData: null,
    error: '未读取到当前楼层 stat_data，请先在酒馆完成首回合建档。',
  };
}
