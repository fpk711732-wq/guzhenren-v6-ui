/**
 * 《蛊真人 V6.0.1》远程知识库模块 (lib/kb-modal.mjs)
 * - 跨 iframe 顶层窗口安全挂载：默认挂载到同源顶层 SillyTavern 视口（彻底避免在狭小聊天气泡 iframe 内被遮罩压住）
 * - iOS 26 液体玻璃从触发按钮弹性弹开；角色志滚轮左收肖像横向叙事，无图角色纯净冷白留白底
 * - 支持可选 onPickItem 回调（创角向导中点开知识库可直接一键把蛊虫/杀招加入空窍）
 * - 懒加载静态分片 JSON + 8000ms AbortController 超时 + 重试降级 + 零未消毒 DOM
 */

const TIMEOUT_MS = 8000;
const KB_CACHE_REV = '7.1.0-p72';
const CATS = [
  ['chars', '角色志（横向叙事）', 'knowledge/chars.json'],
  ['immortal', '仙蛊图鉴', 'knowledge/immortal_gu.json'],
  ['mortal', '凡蛊图鉴', 'knowledge/mortal_gu.json'],
  ['kills', '杀招配方', 'knowledge/killer_moves.json'],
  ['world', '五域设定', 'knowledge/world.json'],
  ['fanon', '二创外挂', 'knowledge/fanon.json'],
];

export function resolveTopWindow() {
  let cur = window;
  try {
    while (cur.parent && cur.parent !== cur) {
      void cur.parent.document;
      cur = cur.parent;
    }
  } catch (_) {}
  return cur;
}

export function ensureStylesheetInDoc(baseUrl, doc) {
  const id = 'gz-v6-tokens-css';
  const existing = doc.getElementById(id);
  const href = baseUrl + 'styles/v6-tokens.css?rev=7.2.1';
  if (existing) {
    if (existing.getAttribute('href') !== href) existing.setAttribute('href', href);
    return;
  }
  const link = doc.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  (doc.head || doc.documentElement).appendChild(link);
}

async function fetchJsonWithTimeout(url, timeoutMs = TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const sep = url.includes('?') ? '&' : '?';
  try {
    const res = await fetch(`${url}${sep}rev=${KB_CACHE_REV}`, { signal: ctrl.signal, cache: 'default' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function createKbModal({ baseUrl, mountRoot = null, useTopWindow = true, onPickItem = null } = {}) {
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const resolvedTop = resolveTopWindow();
  const doc = (mountRoot && mountRoot.ownerDocument) || (useTopWindow ? resolvedTop.document : document);
  const topWin = doc.defaultView || resolvedTop;
  ensureStylesheetInDoc(base, doc);

  let ownedHost = null;
  let hostRoot = mountRoot;
  let onOwnedPal = null;
  if (!hostRoot) {
    ownedHost = doc.createElement('div');
    ownedHost.className = 'gz-v6-root';
    ownedHost.dataset.gzKbPortal = '1';
    const syncOwnedPal = (raw) => {
      const p = typeof raw === 'string' ? raw : (raw && raw.palette);
      const valid = (p === 'mist-forest' || p === 'obsidian-green') ? p : 'porcelain-red';
      ownedHost.setAttribute('data-gz-palette', valid);
    };
    try { syncOwnedPal(topWin.localStorage.getItem('gzr-v7:palette')); } catch (_) {}
    onOwnedPal = (ev) => syncOwnedPal(ev && ev.detail);
    try { topWin.addEventListener('gz-v7-palette-changed', onOwnedPal); } catch (_) {}
    doc.body.appendChild(ownedHost);
    hostRoot = ownedHost;
  }

  function el(tag, cls, text) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  const cache = new Map();
  let curCat = 'chars';
  let curCharId = '方源';
  let curGalleryIdx = 0;
  let charP = 0;
  let charTarget = 0;
  let rafId = 0;
  let charRefs = null;
  let listLimit = 48;
  let activePickCb = onPickItem;

  const bg = el('dialog', 'gz-kb-bg');
  bg.dataset.gzVer = '7.1.0';
  bg.setAttribute('aria-modal', 'true');
  bg.setAttribute('aria-label', '蛊真人远程知识库');

  const dialog = el('div', 'gz-kb-dialog');
  const head = el('div', 'gz-kb-head');
  const hLeft = el('div');
  hLeft.style.display = 'flex';
  hLeft.style.alignItems = 'center';
  hLeft.style.gap = '10px';
  hLeft.style.minWidth = '0';
  hLeft.style.overflow = 'hidden';
  hLeft.appendChild(el('span', 'gz-red-dot'));
  const titleEl = el('strong', 'gz-kb-title', '远程知识库 · iOS 液体玻璃视窗');
  hLeft.appendChild(titleEl);
  hLeft.appendChild(el('span', 'gz-sub', 'v7.1.0 双端静态分片托管'));
  const closeBtn = el('button', 'gz-btn', '关闭');
  closeBtn.type = 'button';
  closeBtn.style.minHeight = '30px';
  closeBtn.style.flex = '0 0 auto';
  head.appendChild(hLeft);
  head.appendChild(closeBtn);

  const tools = el('div', 'gz-kb-tools');
  const tabBar = el('div', 'gz-seg');
  const filterInput = el('input', 'gz-input');
  filterInput.type = 'text';
  filterInput.placeholder = '输入名称或关键词实时筛选…';
  filterInput.style.flex = '1';
  filterInput.style.minWidth = '160px';
  tools.appendChild(tabBar);
  tools.appendChild(filterInput);

  const body = el('div', 'gz-kb-body');
  dialog.appendChild(head);
  dialog.appendChild(tools);
  dialog.appendChild(body);
  bg.appendChild(dialog);

  // ── 词条全文弹窗（挂于同一 Top Layer <dialog> 顶层，桌面与手机均 100% 完整展开不裁切） ──
  const detailVeil = el('div', 'gz-kb-detail-veil');
  detailVeil.hidden = true;
  const detailSheet = el('div', 'gz-kb-detail-sheet');
  detailSheet.setAttribute('role', 'dialog');
  detailSheet.setAttribute('aria-modal', 'true');
  detailSheet.setAttribute('aria-label', '词条全文详情');

  const dHead = el('div', 'gz-kb-detail-head');
  const dHeadL = el('div', 'gz-kb-detail-titlebox');
  const dCatLbl = el('span', 'gz-kb-detail-cat', '');
  const dTitle = el('h3', 'gz-kb-detail-title', '');
  const dTag = el('span', 'gz-pill-tag', '');
  dHeadL.appendChild(dCatLbl);
  dHeadL.appendChild(dTitle);
  dHeadL.appendChild(dTag);

  const dCloseBtn = el('button', 'gz-btn is-black', '返回列表');
  dCloseBtn.type = 'button';
  dCloseBtn.style.minHeight = '30px';
  dCloseBtn.style.flex = '0 0 auto';
  dHead.appendChild(dHeadL);
  dHead.appendChild(dCloseBtn);

  const dBody = el('div', 'gz-kb-detail-body');

  const dFoot = el('div', 'gz-kb-detail-foot');
  const dNavGroup = el('div', 'gz-kb-detail-actions');
  const dPrevBtn = el('button', 'gz-btn', '← 上一条'); dPrevBtn.type = 'button'; dPrevBtn.style.minHeight = '30px';
  const dNextBtn = el('button', 'gz-btn', '下一条 →'); dNextBtn.type = 'button'; dNextBtn.style.minHeight = '30px';
  dNavGroup.appendChild(dPrevBtn);
  dNavGroup.appendChild(dNextBtn);

  const dActGroup = el('div', 'gz-kb-detail-actions');
  const dCopyBtn = el('button', 'gz-btn', '复制全文'); dCopyBtn.type = 'button'; dCopyBtn.style.minHeight = '30px';
  const dPickBtn = el('button', 'gz-btn is-red', '＋ 加入空窍'); dPickBtn.type = 'button'; dPickBtn.style.minHeight = '30px'; dPickBtn.hidden = true;
  dActGroup.appendChild(dCopyBtn);
  dActGroup.appendChild(dPickBtn);
  dFoot.appendChild(dNavGroup);
  dFoot.appendChild(dActGroup);

  detailSheet.appendChild(dHead);
  detailSheet.appendChild(dBody);
  detailSheet.appendChild(dFoot);
  detailVeil.appendChild(detailSheet);
  bg.appendChild(detailVeil);

  let detailState = null; // { kind: 'item'|'char', list, idx, copyText }

  function appendFormattedText(parent, rawText) {
    const text = String(rawText || '').replace(/\r\n?/g, '\n').trim();
    if (!text) {
      parent.appendChild(el('p', 'gz-kb-detail-p', '暂无详细正文。'));
      return;
    }
    // 在独立句段和【小节标】处优雅分段，保留 100% 原始完整文字
    const normalized = text.replace(/\s+(?=【[^】]{1,16}】)/g, '\n\n');
    const blocks = normalized.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    blocks.forEach((blk) => {
      const p = el('p', 'gz-kb-detail-p');
      const re = /(【[^】]{1,20}】)/g;
      let cursor = 0;
      let m;
      while ((m = re.exec(blk)) !== null) {
        if (m.index > cursor) p.appendChild(doc.createTextNode(blk.slice(cursor, m.index)));
        const strong = el('strong', 'gz-kb-detail-sec', m[1]);
        p.appendChild(strong);
        cursor = m.index + m[0].length;
      }
      if (cursor < blk.length) p.appendChild(doc.createTextNode(blk.slice(cursor)));
      parent.appendChild(p);
    });
  }

  function closeDetail() {
    detailState = null;
    detailVeil.classList.remove('is-open');
    detailVeil.hidden = true;
  }

  function renderDetailView() {
    if (!detailState) return;
    const { kind, list, idx } = detailState;
    const catSpec = CATS.find((c) => c[0] === curCat) || CATS[0];
    dBody.replaceChildren();
    dBody.scrollTop = 0;
    dCopyBtn.textContent = '复制全文';

    dPrevBtn.disabled = !list || idx <= 0;
    dNextBtn.disabled = !list || idx >= list.length - 1;

    if (kind === 'char') {
      const c = list[idx];
      dCatLbl.textContent = `${catSpec[1]} · 人物全档 (${idx + 1}/${list.length})`;
      dTitle.textContent = c.name || '未命名人物';
      const metaTag = [c.alias, c.rank].filter(Boolean).join(' · ');
      dTag.textContent = metaTag;
      dTag.hidden = !metaTag;
      dTag.className = 'gz-pill-tag';
      dPickBtn.hidden = true;

      const copyParts = [`【${c.name}】${metaTag ? '（' + metaTag + '）' : ''}`];
      const gallery = Array.isArray(c.gallery) && c.gallery.length ? c.gallery : (c.img ? [{ label: c.name, group: '立绘', img: c.img, note: metaTag }] : []);
      if (gallery.length) {
        const gIdx = Math.min(gallery.length - 1, Math.max(0, curGalleryIdx));
        const gWrap = el('div', 'gz-kb-detail-gallery');
        const gImgBox = el('div', 'gz-kb-detail-artbox');
        const gImg = el('img', 'gz-kb-detail-art');
        const toSrc = (u) => (u.startsWith('http') || u.startsWith('data:') ? u : (base + u));
        gImg.src = toSrc(gallery[gIdx].img);
        gImg.alt = `${c.name} · ${gallery[gIdx].label}`;
        const gCap = el('div', 'gz-kb-detail-artcap', [gallery[gIdx].label, gallery[gIdx].note].filter(Boolean).join(' — '));
        gImgBox.appendChild(gImg);
        gImgBox.appendChild(gCap);
        gWrap.appendChild(gImgBox);
        if (gallery.length > 1) {
          const gPills = el('div', 'gz-kb-detail-gpills');
          gallery.forEach((gv, gi) => {
            const pb = el('button', 'gz-gu-check-pill' + (gi === gIdx ? ' is-picked' : ''), gv.label);
            pb.type = 'button';
            pb.addEventListener('click', () => {
              curGalleryIdx = gi;
              gImg.src = toSrc(gv.img);
              gImg.alt = `${c.name} · ${gv.label}`;
              gCap.textContent = [gv.label, gv.note].filter(Boolean).join(' — ');
              Array.from(gPills.children).forEach((btn, bi) => btn.classList.toggle('is-picked', bi === gi));
            });
            gPills.appendChild(pb);
          });
          gWrap.appendChild(gPills);
        }
        dBody.appendChild(gWrap);
      }
      (c.chapters || []).forEach((ch) => {
        const sec = el('section', 'gz-kb-detail-chap');
        const chHead = el('div', 'gz-kb-detail-chap-head');
        chHead.appendChild(el('span', 'gz-red-dot'));
        chHead.appendChild(el('strong', '', [ch.no, ch.title].filter(Boolean).join(' · ')));
        if (ch.foot) chHead.appendChild(el('span', 'gz-sub', ch.foot));
        sec.appendChild(chHead);
        appendFormattedText(sec, ch.body);
        dBody.appendChild(sec);
        copyParts.push(`${[ch.no, ch.title].filter(Boolean).join(' · ')}\n${ch.body || ''}`);
      });
      if (Array.isArray(c.keys) && c.keys.length) {
        const kwWrap = el('div', 'gz-kb-detail-kws');
        kwWrap.appendChild(el('span', 'gz-sub', '触发词：'));
        c.keys.forEach((kw) => kwWrap.appendChild(el('span', 'gz-pill-tag', kw)));
        dBody.appendChild(kwWrap);
      }
      detailState.copyText = copyParts.join('\n\n');
    } else {
      const it = list[idx];
      dCatLbl.textContent = `${catSpec[1]} · 全文展开 (${idx + 1}/${list.length})`;
      dTitle.textContent = it.t || '未命名词条';
      dTag.textContent = it.tag || '';
      dTag.hidden = !it.tag;
      dTag.className = 'gz-pill-tag' + (curCat === 'fanon' ? ' is-red' : '');

      appendFormattedText(dBody, it.b || '');

      if (Array.isArray(it.k) && it.k.length) {
        const kwWrap = el('div', 'gz-kb-detail-kws');
        kwWrap.appendChild(el('span', 'gz-sub', '检索关键词：'));
        it.k.forEach((kw) => kwWrap.appendChild(el('span', 'gz-pill-tag', kw)));
        dBody.appendChild(kwWrap);
      }

      const canPick = typeof activePickCb === 'function' && ['immortal', 'mortal', 'kills', 'fanon'].includes(curCat);
      dPickBtn.hidden = !canPick;
      if (canPick) {
        dPickBtn.textContent = curCat === 'kills' ? '＋ 录为杀招' : '＋ 加入空窍';
      }
      detailState.copyText = `${it.t}${it.tag ? '（' + it.tag + '）' : ''}\n${it.b || ''}`;
    }
  }

  function openDetail(kind, list, idx) {
    if (!Array.isArray(list) || !list[idx]) return;
    detailState = { kind, list, idx, copyText: '' };
    detailVeil.hidden = false;
    renderDetailView();
    topWin.requestAnimationFrame(() => detailVeil.classList.add('is-open'));
  }

  dCloseBtn.addEventListener('click', closeDetail);
  detailVeil.addEventListener('click', (e) => { if (e.target === detailVeil) closeDetail(); });
  dPrevBtn.addEventListener('click', () => {
    if (detailState && detailState.idx > 0) { detailState.idx -= 1; renderDetailView(); }
  });
  dNextBtn.addEventListener('click', () => {
    if (detailState && detailState.idx < detailState.list.length - 1) { detailState.idx += 1; renderDetailView(); }
  });
  dCopyBtn.addEventListener('click', () => {
    if (!detailState || !detailState.copyText) return;
    const nav = topWin.navigator || navigator;
    if (nav && nav.clipboard && nav.clipboard.writeText) {
      nav.clipboard.writeText(detailState.copyText).then(() => { dCopyBtn.textContent = '已复制全文 ✓'; }, () => { dCopyBtn.textContent = '复制受限'; });
    }
  });
  dPickBtn.addEventListener('click', () => {
    if (!detailState || detailState.kind !== 'item' || typeof activePickCb !== 'function') return;
    activePickCb(curCat, detailState.list[detailState.idx]);
    dPickBtn.textContent = '✓ 已加入';
  });

  hostRoot.appendChild(bg);

  let syncTimer = 0;
  function syncViewportRect() {
    if (!bg.classList.contains('is-open')) return;
    const vv = topWin.visualViewport;
    const vw = Math.max(240, Math.round((vv && vv.width) || topWin.innerWidth || doc.documentElement.clientWidth || 390));
    const vh = Math.max(240, Math.round((vv && vv.height) || topWin.innerHeight || doc.documentElement.clientHeight || 640));
    const isMobile = vw <= 640;
    const padY = isMobile ? 10 : 24;
    const padX = isMobile ? 8 : 24;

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
    bg.style.setProperty('min-width', '0', 'important');
    bg.style.setProperty('min-height', '0', 'important');
    bg.style.setProperty('margin', '0', 'important');
    bg.style.setProperty('border', '0', 'important');
    bg.style.setProperty('border-radius', '0', 'important');
    bg.style.setProperty('padding', `${padY}px ${padX}px`, 'important');
    bg.style.setProperty('box-sizing', 'border-box', 'important');
    bg.style.setProperty('overflow-y', 'auto', 'important');
    bg.style.setProperty('overflow-x', 'hidden', 'important');
    bg.style.setProperty('transform', 'none', 'important');

    // 实测屏幕坐标自校验：无论宿主 html/body 存在 translateZ(0)、scrollTop、zoom 或主题覆写，强行对齐真实视口 (0, 0)
    try {
      const r = bg.getBoundingClientRect();
      const targetTop = (vv && vv.offsetTop) ? vv.offsetTop : 0;
      const targetLeft = (vv && vv.offsetLeft) ? vv.offsetLeft : 0;
      if (Math.abs(r.top - targetTop) > 1.5) {
        bg.style.setProperty('top', Math.round(targetTop - r.top) + 'px', 'important');
      }
      if (Math.abs(r.left - targetLeft) > 1.5) {
        bg.style.setProperty('left', Math.round(targetLeft - r.left) + 'px', 'important');
      }
    } catch (_) {}

    const innerW = isMobile ? Math.max(224, vw - padX * 2) : Math.min(1000, Math.max(280, vw - padX * 2));
    const innerMaxH = Math.max(220, vh - padY * 2);
    dialog.style.setProperty('width', innerW + 'px', 'important');
    dialog.style.setProperty('max-width', '100%', 'important');
    dialog.style.setProperty('max-height', innerMaxH + 'px', 'important');
    dialog.style.setProperty('margin', 'auto', 'important');
    dialog.style.setProperty('flex', '0 1 auto', 'important');
  }

  let vpBound = false;
  function bindViewportSync() {
    if (vpBound) return;
    vpBound = true;
    topWin.addEventListener('resize', syncViewportRect, { passive: true });
    topWin.addEventListener('scroll', syncViewportRect, { passive: true });
    if (topWin.visualViewport) {
      topWin.visualViewport.addEventListener('resize', syncViewportRect);
      topWin.visualViewport.addEventListener('scroll', syncViewportRect);
    }
  }
  function unbindViewportSync() {
    if (!vpBound) return;
    vpBound = false;
    topWin.removeEventListener('resize', syncViewportRect);
    topWin.removeEventListener('scroll', syncViewportRect);
    if (topWin.visualViewport) {
      topWin.visualViewport.removeEventListener('resize', syncViewportRect);
      topWin.visualViewport.removeEventListener('scroll', syncViewportRect);
    }
  }

  function close() {
    closeDetail();
    bg.classList.remove('is-open');
    bg.style.removeProperty('display');
    unbindViewportSync();
    if (syncTimer) { topWin.clearTimeout(syncTimer); syncTimer = 0; }
    if (rafId) { topWin.cancelAnimationFrame(rafId); rafId = 0; }
    try { if (bg.open && typeof bg.close === 'function') bg.close(); } catch (_) {}
  }
  closeBtn.addEventListener('click', close);
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  bg.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (detailState) closeDetail();
    else close();
  });

  function onDocKey(e) {
    if (!bg.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      if (detailState) { e.stopPropagation(); closeDetail(); }
      else close();
    } else if (detailState && e.key === 'ArrowLeft' && detailState.idx > 0) {
      detailState.idx -= 1; renderDetailView();
    } else if (detailState && e.key === 'ArrowRight' && detailState.idx < detailState.list.length - 1) {
      detailState.idx += 1; renderDetailView();
    }
  }
  doc.addEventListener('keydown', onDocKey);

  function applyCharP(p) {
    if (!charRefs) return;
    const isNarrow = (topWin.innerWidth || 1024) <= 640;
    const shrinkP = Math.min(1, p / 0.36);
    const eased = 1 - Math.pow(1 - shrinkP, 3);
    const targetPct = isNarrow ? 100 : 65; // 手机端向左完全滑出腾出全屏阅读宽度，桌面端保留 35% 肖像栏
    const wPct = Math.max(0, 100 - eased * targetPct);
    charRefs.photoPane.style.width = wPct.toFixed(2) + '%';
    charRefs.photoPane.style.borderRightWidth = wPct < 1 ? '0px' : '1px';
    charRefs.wheelBtn.style.opacity = String(Math.max(0, 1 - shrinkP * 2.2).toFixed(2));
    charRefs.wheelBtn.style.pointerEvents = shrinkP > 0.45 ? 'none' : 'auto';
    const railP = Math.max(0, Math.min(1, (p - 0.38) / 0.62));
    const vpW = charRefs.storyVp.clientWidth || (isNarrow ? 320 : 560);
    const railW = charRefs.storyRail.scrollWidth || 1240;
    const shift = Math.max(0, railW - vpW + 16);
    charRefs.storyRail.style.transform = 'translate3d(' + (-railP * shift).toFixed(1) + 'px,0,0)';
    charRefs.storyRail.style.opacity = String(Math.min(1, Math.max(0, (p - 0.14) * 3.4)).toFixed(2));
    charRefs.scrubFill.style.width = (p * 100).toFixed(1) + '%';
    charRefs.pctLbl.textContent = p < 0.04
      ? (isNarrow ? '全幅画册页（左滑或点按钮展开）' : '全幅画册页（滚动滚轮收拢）')
      : (p < 0.36 ? '肖像向左收拢 ' + Math.round(p * 100) + '%' : '横向叙事推进 ' + Math.round(p * 100) + '%');
  }

  function tickLerp() {
    const diff = charTarget - charP;
    const reduced = hostRoot.getAttribute('data-gz-reduced') === 'true';
    if (Math.abs(diff) < 0.002 || reduced) {
      charP = charTarget;
      applyCharP(charP);
      rafId = 0;
      return;
    }
    charP += diff * 0.24;
    applyCharP(charP);
    rafId = topWin.requestAnimationFrame(tickLerp);
  }

  function setCharTarget(v) {
    charTarget = Math.max(0, Math.min(1, v));
    if (!rafId) rafId = topWin.requestAnimationFrame(tickLerp);
  }

  function renderChars(list) {
    const q = filterInput.value.trim().toLowerCase();
    const filtered = list.filter((c) => {
      if (!q) return true;
      return (c.name || '').toLowerCase().includes(q)
        || (c.id || '').toLowerCase().includes(q)
        || (c.alias || '').toLowerCase().includes(q)
        || (c.rank || '').toLowerCase().includes(q)
        || (c.keys || []).some((k) => k.toLowerCase().includes(q));
    });
    if (!filtered.length) {
      body.appendChild(el('div', 'gz-sub', '暂无匹配人物词条'));
      return;
    }
    const active = filtered.find((c) => c.id === curCharId || c.name === curCharId)
      || filtered.find((c) => (c.keys || []).includes(curCharId) || (c.name || '').includes(curCharId))
      || filtered[0];
    curCharId = active.id;

    const strip = el('div', 'gz-char-strip');
    const picks = el('div', 'gz-char-picks');
    filtered.slice(0, 18).forEach((c) => {
      const b = el('button', 'gz-btn' + (c.id === active.id ? ' is-black' : ''), c.name);
      b.type = 'button';
      b.style.minHeight = '28px';
      b.style.padding = '2px 11px';
      b.addEventListener('click', () => { curCharId = c.id; curGalleryIdx = 0; charP = 0; charTarget = 0; renderCurrent(list); });
      picks.appendChild(b);
    });
    strip.appendChild(picks);
    const stripRight = el('div');
    stripRight.style.display = 'flex'; stripRight.style.alignItems = 'center'; stripRight.style.gap = '8px'; stripRight.style.flexWrap = 'wrap';
    stripRight.appendChild(el('span', 'gz-sub', `共匹配 ${filtered.length} 位 · 滚轮收拢或点卡片弹窗看全文`));
    const fullCharBtn = el('button', 'gz-btn', '弹窗看全档 ⤢');
    fullCharBtn.type = 'button'; fullCharBtn.style.minHeight = '26px'; fullCharBtn.style.padding = '2px 10px'; fullCharBtn.style.fontSize = '11.5px';
    const activeIdx = filtered.indexOf(active);
    fullCharBtn.addEventListener('click', () => openDetail('char', filtered, activeIdx >= 0 ? activeIdx : 0));
    stripRight.appendChild(fullCharBtn);
    strip.appendChild(stripRight);
    body.appendChild(strip);

    // 若角色有多阶段 / 分身立绘画廊（如方源 8 阶段 + 7 分身、白凝冰 3 阶段、黑楼兰/方正/龙公/琅琊地灵等），渲染切换胶囊条
    const gallery = Array.isArray(active.gallery) && active.gallery.length ? active.gallery : null;
    if (gallery && curGalleryIdx >= gallery.length) curGalleryIdx = 0;
    const activeVariant = gallery ? gallery[curGalleryIdx] : null;
    const resolvedImgPath = (activeVariant && activeVariant.img) || active.img || '';

    if (gallery && gallery.length > 1) {
      const gBar = el('div', 'gz-char-gallery-bar');
      const groups = [];
      const groupMap = new Map();
      gallery.forEach((gv, gi) => {
        const gName = gv.group || '阶段 / 形态';
        if (!groupMap.has(gName)) {
          const arr = [];
          groupMap.set(gName, arr);
          groups.push([gName, arr]);
        }
        groupMap.get(gName).push({ gv, gi });
      });
      groups.forEach(([gName, items]) => {
        const row = el('div', 'gz-char-gallery-row');
        row.appendChild(el('span', 'gz-char-gallery-lbl', gName));
        const pills = el('div', 'gz-char-gallery-pills');
        items.forEach(({ gv, gi }) => {
          const pb = el('button', 'gz-gu-check-pill' + (gi === curGalleryIdx ? ' is-picked' : ''), gv.label);
          pb.type = 'button';
          pb.title = gv.note || gv.label;
          pb.addEventListener('click', () => {
            curGalleryIdx = gi;
            renderCurrent(list);
          });
          pills.appendChild(pb);
        });
        row.appendChild(pills);
        gBar.appendChild(row);
      });
      body.appendChild(gBar);
    }

    const stage = el('div', 'gz-char-stage');
    const photoPane = el('div', 'gz-char-photo');
    const hasImg = Boolean(resolvedImgPath);

    function switchToBlank() {
      photoPane.classList.add('is-blank');
      if (!photoPane.querySelector('.gz-char-blank-tag')) {
        const bt = el('div', 'gz-char-blank-tag');
        bt.appendChild(el('span', 'gz-red-dot'));
        bt.appendChild(el('span', '', '肖像留白 · 待补充'));
        photoPane.appendChild(bt);
      }
    }

    if (hasImg) {
      const img = el('img');
      img.src = resolvedImgPath.startsWith('http') || resolvedImgPath.startsWith('data:') ? resolvedImgPath : (base + resolvedImgPath);
      img.alt = active.name + (activeVariant ? ' · ' + activeVariant.label : '') + '肖像';
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', () => openDetail('char', filtered, activeIdx >= 0 ? activeIdx : 0));
      img.addEventListener('error', () => { img.remove(); const g = photoPane.querySelector('.gz-char-grad'); if (g) g.remove(); switchToBlank(); }, { once: true });
      photoPane.appendChild(img);
      photoPane.appendChild(el('div', 'gz-char-grad'));
    } else {
      switchToBlank();
    }

    const cap = el('div', 'gz-char-cap');
    cap.appendChild(el('h3', '', active.name));
    const subMeta = activeVariant
      ? [activeVariant.label, activeVariant.note].filter(Boolean).join(' · ')
      : [active.alias, active.rank].filter(Boolean).join(' · ');
    cap.appendChild(el('div', 'gz-char-meta', subMeta));
    photoPane.appendChild(cap);

    const wheelBtn = el('button', 'gz-char-wheel-btn');
    wheelBtn.type = 'button';
    wheelBtn.appendChild(el('span', 'gz-red-dot'));
    wheelBtn.appendChild(el('span', '', hasImg ? '滚轮收拢照片 · 点此展开 ⇢' : '滚轮收拢留白页 · 展开介绍 ⇢'));
    wheelBtn.addEventListener('click', () => setCharTarget(0.55));
    photoPane.appendChild(wheelBtn);

    const storyVp = el('div', 'gz-char-story-vp');
    const storyRail = el('div', 'gz-char-rail');
    (active.chapters || []).forEach((ch) => {
      const card = el('article', 'gz-chap-card is-clickable');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `展开「${active.name}」完整人物档案`);
      const no = el('div', 'gz-chap-no');
      no.appendChild(el('span', 'gz-red-dot'));
      no.appendChild(el('span', '', ch.no || ''));
      card.appendChild(no);
      card.appendChild(el('h4', '', ch.title || ''));
      card.appendChild(el('p', '', ch.body || ''));
      const foot = el('div', 'gz-chap-foot');
      foot.style.display = 'flex'; foot.style.justifyContent = 'space-between'; foot.style.alignItems = 'center';
      foot.appendChild(el('span', '', ch.foot || ''));
      foot.appendChild(el('span', 'gz-kb-more-cue', '点击看全文 ⤢'));
      card.appendChild(foot);
      card.addEventListener('click', () => openDetail('char', filtered, activeIdx >= 0 ? activeIdx : 0));
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail('char', filtered, activeIdx >= 0 ? activeIdx : 0); } });
      storyRail.appendChild(card);
    });
    storyVp.appendChild(storyRail);
    stage.appendChild(photoPane);
    stage.appendChild(storyVp);
    body.appendChild(stage);

    const scrub = el('div', 'gz-scrubber');
    const pctLbl = el('span', 'gz-sub');
    pctLbl.style.minWidth = '165px';
    const track = el('div', 'gz-scrub-track');
    const fill = el('div', 'gz-scrub-fill');
    track.appendChild(fill);
    track.addEventListener('click', (ev) => {
      const r = track.getBoundingClientRect();
      setCharTarget((ev.clientX - r.left) / Math.max(1, r.width));
    });
    const bWrap = el('div');
    bWrap.style.display = 'flex';
    bWrap.style.gap = '6px';
    const bReset = el('button', 'gz-btn', '复原全幅');
    bReset.type = 'button'; bReset.style.minHeight = '28px';
    bReset.addEventListener('click', () => setCharTarget(0));
    const bStep = el('button', 'gz-btn is-red', '推进一步 ⇢');
    bStep.type = 'button'; bStep.style.minHeight = '28px';
    bStep.addEventListener('click', () => {
      if (charTarget >= 0.92) setCharTarget(0);
      else if (charTarget < 0.08) setCharTarget(0.38);
      else setCharTarget(Math.min(1, charTarget + 0.31));
    });
    bWrap.appendChild(bReset);
    bWrap.appendChild(bStep);
    scrub.appendChild(pctLbl);
    scrub.appendChild(track);
    scrub.appendChild(bWrap);
    body.appendChild(scrub);

    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      setCharTarget(charTarget + d * 0.00115);
    }, { passive: false });

    // 手机端单指左右滑动直接驱动横向叙事推进
    let touchStartX = 0;
    let touchStartY = 0;
    let touchBaseP = 0;
    let touchAxis = null;
    stage.addEventListener('touchstart', (e) => {
      if (!e.touches || !e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchBaseP = charTarget;
      touchAxis = null;
    }, { passive: true });
    stage.addEventListener('touchmove', (e) => {
      if (!e.touches || !e.touches.length) return;
      const dx = touchStartX - e.touches[0].clientX;
      const dy = touchStartY - e.touches[0].clientY;
      if (!touchAxis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        touchAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }
      if (touchAxis === 'x') {
        e.preventDefault();
        const span = Math.max(220, stage.clientWidth || 340);
        setCharTarget(touchBaseP + dx / (span * 1.35));
      }
    }, { passive: false });

    charRefs = { photoPane, storyVp, storyRail, wheelBtn, scrubFill: fill, pctLbl };
    applyCharP(charP);
  }

  function renderCards(list) {
    const q = filterInput.value.trim().toLowerCase();
    const filtered = list.filter((it) => {
      if (!q) return true;
      return (it.t || '').toLowerCase().includes(q)
        || (it.b || '').toLowerCase().includes(q)
        || (it.tag || '').toLowerCase().includes(q)
        || (it.k || []).some((k) => k.toLowerCase().includes(q));
    });
    body.appendChild(el('div', 'gz-sub', `当前分类共收录 ${list.length} 条，命中 ${filtered.length} 条 · 点击任意词条弹窗展开完整全文`));
    if (!filtered.length) {
      body.appendChild(el('div', 'gz-sub', '暂无匹配词条，可换个关键词重试'));
      return;
    }
    const grid = el('div', 'gz-grid-2');
    filtered.slice(0, listLimit).forEach((it, idx) => {
      const card = el('article', 'gz-glass-card gz-kb-card');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `点击展开「${it.t}」完整内容`);
      const top = el('div', 'gz-kb-card-top');
      top.appendChild(el('strong', '', it.t));
      const rightBox = el('div', 'gz-kb-card-right');
      if (it.tag) rightBox.appendChild(el('span', 'gz-pill-tag' + (curCat === 'fanon' ? ' is-red' : ''), it.tag));
      if (typeof activePickCb === 'function' && ['immortal', 'mortal', 'kills', 'fanon'].includes(curCat)) {
        const pickBtn = el('button', 'gz-btn is-black', curCat === 'kills' ? '＋ 录为杀招' : '＋ 加入空窍');
        pickBtn.type = 'button';
        pickBtn.style.minHeight = '26px';
        pickBtn.style.padding = '2px 9px';
        pickBtn.style.fontSize = '11px';
        pickBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          activePickCb(curCat, it);
          pickBtn.textContent = '✓ 已加入';
        });
        rightBox.appendChild(pickBtn);
      }
      top.appendChild(rightBox);

      const fullBody = String(it.b || '');
      const p = el('div', 'gz-kb-card-excerpt', fullBody);

      const foot = el('div', 'gz-kb-card-foot');
      const lenHint = fullBody.length > 90 ? `全文 ${fullBody.length} 字` : '查看详情';
      foot.appendChild(el('span', 'gz-sub', lenHint));
      const expBtn = el('button', 'gz-kb-expand-btn', '展开全文 ⤢');
      expBtn.type = 'button';
      expBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDetail('item', filtered, idx);
      });
      foot.appendChild(expBtn);

      card.addEventListener('click', () => openDetail('item', filtered, idx));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDetail('item', filtered, idx);
        }
      });

      card.appendChild(top);
      card.appendChild(p);
      card.appendChild(foot);
      grid.appendChild(card);
    });
    body.appendChild(grid);
    if (filtered.length > listLimit) {
      const more = el('button', 'gz-btn', `展开更多（剩余 ${filtered.length - listLimit} 条）`);
      more.type = 'button';
      more.style.justifySelf = 'center';
      more.addEventListener('click', () => { listLimit += 60; renderCurrent(list); });
      body.appendChild(more);
    }
  }

  function renderCurrent(list) {
    body.replaceChildren();
    body.scrollTop = 0;
    charRefs = null;
    if (curCat === 'chars') renderChars(list);
    else renderCards(list);
    syncViewportRect();
  }

  async function loadCategory(catId) {
    const spec = CATS.find((c) => c[0] === catId) || CATS[0];
    curCat = spec[0];
    listLimit = 48;
    Array.from(tabBar.children).forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.cat === curCat));
    });
    if (cache.has(curCat)) {
      renderCurrent(cache.get(curCat));
      return;
    }
    body.replaceChildren(el('div', 'gz-sub', `正在从远程分片加载「${spec[1]}」…`));
    try {
      const raw = await fetchJsonWithTimeout(base + spec[2]);
      const items = Array.isArray(raw) ? raw : (raw.items || []);
      cache.set(curCat, items);
      if (curCat === spec[0]) renderCurrent(items);
    } catch (err) {
      body.replaceChildren();
      const box = el('div', 'gz-glass-card');
      box.appendChild(el('strong', '', '远程知识库分片加载失败或超时（8000ms）'));
      box.appendChild(el('div', 'gz-sub', '请检查网络连通性，或点击下方按钮重试；游戏主流程不受影响。'));
      const retry = el('button', 'gz-btn is-red', '重新加载本分类');
      retry.type = 'button';
      retry.style.justifySelf = 'start';
      retry.addEventListener('click', () => loadCategory(curCat));
      box.appendChild(retry);
      body.appendChild(box);
    }
  }

  CATS.forEach(([id, label]) => {
    const b = el('button', '', label);
    b.type = 'button';
    b.dataset.cat = id;
    b.setAttribute('aria-pressed', String(id === curCat));
    b.addEventListener('click', () => { filterInput.value = ''; loadCategory(id); });
    tabBar.appendChild(b);
  });

  filterInput.addEventListener('input', () => {
    if (cache.has(curCat)) renderCurrent(cache.get(curCat));
  });

  function open(catId = 'chars', triggerEl = null, focusChar = null, pickCb = undefined) {
    if (pickCb !== undefined) activePickCb = pickCb;
    if (focusChar) { curCharId = focusChar; curGalleryIdx = 0; charP = 0; charTarget = 0; }
    let ox = 50, oy = 50;
    if (triggerEl && typeof triggerEl.getBoundingClientRect === 'function') {
      try {
        const r = triggerEl.getBoundingClientRect();
        const sameDoc = triggerEl.ownerDocument === doc;
        if (sameDoc) {
          ox = Math.max(8, Math.min(92, ((r.left + r.width / 2) / Math.max(1, topWin.innerWidth)) * 100));
          oy = Math.max(8, Math.min(92, ((r.top + r.height / 2) / Math.max(1, topWin.innerHeight)) * 100));
        }
      } catch (_) {}
    }
    dialog.style.setProperty('--lg-ox', ox.toFixed(1) + '%');
    dialog.style.setProperty('--lg-oy', oy.toFixed(1) + '%');
    // 优先进入浏览器原生 Top Layer（#top-layer），彻底脱离宿主 html translateZ(0) / body fixed / scrollY 裁切！
    try {
      if (!bg.open && typeof bg.showModal === 'function') bg.showModal();
    } catch (_) {}
    bg.classList.remove('is-open');
    bg.classList.add('is-open');
    bg.scrollTop = 0;
    syncViewportRect();
    void dialog.offsetWidth;
    bindViewportSync();
    topWin.requestAnimationFrame(syncViewportRect);
    if (syncTimer) topWin.clearTimeout(syncTimer);
    syncTimer = topWin.setTimeout(syncViewportRect, 140);
    loadCategory(catId);
  }

  return {
    open,
    close,
    destroy() {
      close();
      doc.removeEventListener('keydown', onDocKey);
      bg.remove();
      if (onOwnedPal) { try { topWin.removeEventListener('gz-v7-palette-changed', onOwnedPal); } catch (_) {} }
      if (ownedHost) ownedHost.remove();
    },
  };
}
