/* AC3 — 隊伍屬性互補與弱點分析（Gen 8 劍／盾）
 *
 * 資料：data/generated/ac3-data.js（由 scripts/build_ac3_data.py 產生）
 *   AC3_DATA.types  : 18 種屬性 [{id, key, zh}]，陣列索引 0~17 就是屬性編號
 *   AC3_DATA.chart  : chart[攻擊屬性][防守屬性] = 倍率（0、0.5、1、2）
 *   AC3_DATA.roster : 劍／盾可用的寶可夢 [{id, species, zh, en, t:[屬性索引], stats, final, legend, battleOnly}]
 *
 * 畫面：
 *   View A 弱點熱圖     隊員 × 攻擊屬性
 *   View B 全隊弱點總表 每種攻擊屬性有幾隻怕／抗（一格 = 一隻隊員）
 *   View C 本系攻擊打點 每種防守屬性有幾隻能用本系招式打出 2 倍
 *   What-if 替換建議   分析元件：試放每種屬性組合，排序曝險分數下降最多的
 *
 * 連動：點屬性（熱圖欄標、B/C 的欄）→ 三張圖一起標示該屬性；
 *       點隊員（熱圖列、隊伍卡片）→ 三張圖只突顯這隻；
 *       What-if 長條滑過 → 熱圖、B、C、指標一起預覽替換後的結果。
 */
(() => {
  const DATA = window.AC3_DATA;
  const ROOT = '../../';             // 本頁在 pages/ac3/，共用資源要回到專案根目錄
  const MAX = 6;
  const SAMPLE = [130, 823, 887, 445, 6, 861]; // 暴鯉龍、鋼鎧鴉、多龍巴魯托、烈咬陸鯊、噴火龍、長毛巨魔
  const STORAGE_KEY = 'visualdex.team';

  const statusEl = document.querySelector('#data-status');
  if (!window.d3 || !DATA) {
    statusEl.textContent = '找不到 D3 或 AC3 資料。請在專案根目錄執行：python scripts/build_ac3_data.py';
    statusEl.classList.add('error');
    return;
  }

  const TYPES = DATA.types;
  const CHART = DATA.chart;
  const ROSTER = DATA.roster;
  const byId = new Map(ROSTER.map(p => [p.id, p]));
  const typeName = a => TYPES[a].zh;
  // 英文屬性名稱較長，18 欄放不下：英文介面時把 View B／C 的 x 軸文字斜放
  const tiltLabels = axisG => {
    const en = document.documentElement.lang === 'en';
    axisG.selectAll('text')
      .attr('transform', en ? 'rotate(-40)' : null)
      .attr('text-anchor', en ? 'end' : 'middle')
      .attr('dx', en ? '-0.2em' : null)
      .attr('dy', en ? '0.9em' : '0.71em');
  };
  const typeLabel = p => p.t.map(typeName).join(' / ');

  // ---------- 倍率的顏色、文字、分數 ----------
  const LEVELS = [
    {m: 4,    label: '4×', fill: '#c22e30', ink: '#fff',    score: 2,  name: '4 倍'},
    {m: 2,    label: '2×', fill: '#f4a3a0', ink: '#191919', score: 1,  name: '2 倍'},
    {m: 1,    label: '',   fill: '#efefef', ink: '#666',    score: 0,  name: '普通'},
    {m: 0.5,  label: '½',  fill: '#a9cbf2', ink: '#191919', score: -1, name: '½ 倍'},
    {m: 0.25, label: '¼',  fill: '#4f8fdc', ink: '#fff',    score: -2, name: '¼ 倍'},
    {m: 0,    label: '0',  fill: '#1d4f91', ink: '#fff',    score: -2, name: '免疫'}
  ];
  const level = m => LEVELS.find(l => l.m === m) || LEVELS[2];
  const OFFENSE = '#2a8c7e';

  // ---------- 狀態 ----------
  const state = {
    team: [],            // pokemon id 陣列（最多 6）
    focusType: null,     // 目前點選的屬性索引
    focusMember: null,   // 目前點選的隊員位置（0~5）
    sort: 'type',        // View B 排序：type | risk
    targetSlot: null,    // 搜尋時要放入的位置
    whatifSlot: 0,       // What-if 的位置
    preview: null,       // {slot, team, label}：滑過替換建議時的暫時隊伍
    pickedCombo: null    // What-if 點選的屬性組合
  };

  // ---------- 計算（分析元件的核心） ----------
  // 一隻寶可夢被某攻擊屬性打的倍率 = 對牠每個屬性的倍率相乘
  const multiplier = (a, p) => p.t.reduce((m, d) => m * CHART[a][d], 1);

  function analyze(teamIds) {
    const members = teamIds.map(id => byId.get(id)).filter(Boolean);
    const perType = TYPES.map((_, a) => {
      const cells = members.map((p, i) => ({slot: i, p, m: multiplier(a, p)}));
      const weak = cells.filter(c => c.m > 1);
      const resist = cells.filter(c => c.m < 1);
      const exposure = d3.sum(cells, c => level(c.m).score);
      return {a, cells, weak, resist, exposure};
    });
    // 本系打點：防守屬性 d，隊員任一本身屬性 s 打 d 達 2 倍以上
    const coverage = TYPES.map((_, d) => ({
      a: d,
      hitters: members.map((p, i) => ({slot: i, p, best: d3.max(p.t, s => CHART[s][d])})).filter(h => h.best >= 2)
    }));
    return {
      members, perType, coverage,
      risk: d3.sum(perType, t => Math.max(0, t.exposure)),
      danger: perType.filter(t => t.weak.length >= 3).length,
      unresisted: members.length ? perType.filter(t => t.resist.length === 0).length : 0,
      covered: coverage.filter(c => c.hitters.length > 0).length
    };
  }

  // ---------- 共用：存檔、提示框、圖片 ----------
  function saveTeam() {
    const ids = state.team.join(',');
    try { localStorage.setItem(STORAGE_KEY, ids); } catch (e) { /* 部分瀏覽器以 file:// 開啟時不能用 */ }
    history.replaceState(null, '', ids ? `#team=${ids}` : location.pathname);
    if (window.VisualDex?.setState) VisualDex.setState({team: [...state.team]});
  }
  function loadTeam() {
    const fromHash = location.hash.match(/team=([\d,]+)/);
    let raw = fromHash ? fromHash[1] : null;
    if (!raw) { try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; } }
    const ids = raw ? raw.split(',').map(Number).filter(id => byId.has(id)).slice(0, MAX) : [];
    return ids.length ? ids : [...SAMPLE];
  }
  const imgPath = id => ROOT + (window.VisualDex?.pokemonImagePath ? VisualDex.pokemonImagePath(id) : `assets/images/pokemon/${id}.png`);

  const tip = document.querySelector('#tooltip');
  function showTip(event, html) {
    tip.innerHTML = html;
    tip.style.opacity = 1;
    const x = Math.min(event.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    const y = event.clientY + 14 + tip.offsetHeight > window.innerHeight ? event.clientY - tip.offsetHeight - 10 : event.clientY + 14;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  const hideTip = () => { tip.style.opacity = 0; };

  // ---------- 主更新 ----------
  function update({skipWhatif = false} = {}) {
    const base = analyze(state.team);
    const shown = state.preview ? analyze(state.preview.team) : base;
    renderSlots();
    renderMetrics(base, shown);
    renderHeatmap(shown);
    renderWeakbar(shown);
    renderCoverage(shown);
    renderFocusInfo(shown);
    if (!skipWhatif) renderWhatif(base);
  }

  // ---------- 01 隊伍卡片 ----------
  function renderSlots() {
    const box = document.querySelector('#team-slots');
    box.innerHTML = '';
    for (let i = 0; i < MAX; i++) {
      const p = byId.get(state.team[i]);
      const el = document.createElement('div');
      el.className = 'slot' + (p ? '' : ' empty') + (state.focusMember === i && p ? ' selected' : '') + (state.targetSlot === i ? ' target' : '');
      if (p) {
        el.innerHTML = `<span class="slot-no">${i + 1}</span>
          <div class="portrait"><img alt="" src="${imgPath(p.id)}"></div>
          <strong>${p.zh}</strong>
          <div class="types">${p.t.map(a => `<span class="type-chip">${typeName(a)}</span>`).join('')}</div>
          <div class="slot-actions"><button type="button" data-act="swap" title="替換這隻">⇄ 換</button><button type="button" data-act="remove" title="移出隊伍">✕</button></div>`;
        el.querySelector('img').addEventListener('error', e => { e.target.replaceWith(Object.assign(document.createElement('span'), {textContent: `#${p.species}`})); });
        el.addEventListener('click', e => {
          const act = e.target.closest('button')?.dataset.act;
          if (act === 'remove') { removeMember(i); return; }
          if (act === 'swap') { setTarget(i); return; }
          state.focusMember = state.focusMember === i ? null : i;
          update({skipWhatif: true});
        });
      } else {
        el.innerHTML = `<span class="slot-no">${i + 1}</span>＋ 空位<br><small>用左邊搜尋加入</small>`;
        el.addEventListener('click', () => setTarget(Math.min(i, state.team.length)));
      }
      box.append(el);
    }
    const label = document.querySelector('#target-slot-label');
    if (state.targetSlot != null && state.team[state.targetSlot] != null) label.textContent = `替換第 ${state.targetSlot + 1} 格（${byId.get(state.team[state.targetSlot]).zh}）`;
    else if (state.team.length < MAX) label.textContent = `第 ${state.team.length + 1} 格（空位）`;
    else label.textContent = '隊伍已滿，請先按某隻的「⇄ 換」';
  }

  function setTarget(i) {
    state.targetSlot = i;
    state.whatifSlot = i;
    state.pickedCombo = null;
    update();
    document.querySelector('#search').focus();
  }
  function removeMember(i) {
    state.team.splice(i, 1);
    state.focusMember = null; state.targetSlot = null; state.preview = null; state.pickedCombo = null;
    state.whatifSlot = Math.min(state.whatifSlot, state.team.length);
    saveTeam(); update();
  }
  function putMember(id, slot) {
    if (slot != null && slot < state.team.length) state.team[slot] = id;
    else if (state.team.length < MAX) state.team.push(id);
    else return false;
    state.targetSlot = null; state.preview = null; state.pickedCombo = null;
    saveTeam(); update();
    return true;
  }

  // ---------- 搜尋 ----------
  const searchInput = document.querySelector('#search');
  const resultList = document.querySelector('#search-results');
  let results = [], activeResult = 0;
  function runSearch() {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) { resultList.hidden = true; results = []; return; }
    results = ROSTER.filter(p => !p.battleOnly && (p.zh.includes(q) || p.en.includes(q) || String(p.species) === q)).slice(0, 12);
    activeResult = 0;
    resultList.innerHTML = results.length ? '' : '<li>找不到（只列出《劍／盾》可用的寶可夢）</li>';
    results.forEach((p, k) => {
      const li = document.createElement('li');
      if (k === 0) li.className = 'active';
      li.innerHTML = `<img alt="" width="28" height="28" src="${imgPath(p.id)}"><span>${p.zh}</span><small>#${p.species} · ${typeLabel(p)}</small>`;
      li.querySelector('img').addEventListener('error', e => { e.target.style.visibility = 'hidden'; });
      li.addEventListener('mousedown', e => { e.preventDefault(); choose(p); });
      resultList.append(li);
    });
    resultList.hidden = false;
  }
  function choose(p) {
    if (putMember(p.id, state.targetSlot)) { searchInput.value = ''; resultList.hidden = true; }
  }
  searchInput.addEventListener('input', runSearch);
  searchInput.addEventListener('blur', () => setTimeout(() => { resultList.hidden = true; }, 120));
  searchInput.addEventListener('keydown', e => {
    if (!results.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      activeResult = (activeResult + (e.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length;
      [...resultList.children].forEach((li, k) => li.classList.toggle('active', k === activeResult));
    } else if (e.key === 'Enter') { e.preventDefault(); choose(results[activeResult]); }
    else if (e.key === 'Escape') { resultList.hidden = true; }
  });
  document.querySelector('#sample-team').addEventListener('click', () => {
    Object.assign(state, {team: [...SAMPLE], focusMember: null, focusType: null, targetSlot: null, preview: null, pickedCombo: null, whatifSlot: 0});
    saveTeam(); update();
  });
  document.querySelector('#clear-team').addEventListener('click', () => {
    Object.assign(state, {team: [], focusMember: null, focusType: null, targetSlot: null, preview: null, pickedCombo: null, whatifSlot: 0});
    saveTeam(); update();
  });

  // ---------- 指標 ----------
  function renderMetrics(base, shown) {
    const delta = (now, before, lowerIsBetter) => {
      if (!state.preview || now === before) return '';
      const better = lowerIsBetter ? now < before : now > before;
      return `<span class="delta ${better ? 'good' : 'bad'}">${now > before ? '▲' : '▼'} ${now - before > 0 ? '+' : ''}${now - before}</span>`;
    };
    const cards = [
      ['曝險分數', shown.risk, delta(shown.risk, base.risk, true), '越低越好。各屬性「怕」減「抗」的加總（見下方說明）'],
      ['危險屬性', shown.danger, delta(shown.danger, base.danger, true), '有 3 隻以上隊員怕的攻擊屬性數'],
      ['無人抵抗', shown.unresisted, delta(shown.unresisted, base.unresisted, true), '沒有任何隊員抗或免疫的攻擊屬性數'],
      ['本系打點', `${shown.covered}<small> / 18</small>`, delta(shown.covered, base.covered, false), '能用本系招式打出 2 倍的防守屬性數']
    ];
    document.querySelector('#metrics').innerHTML = cards.map(([t, v, d, s]) =>
      `<div class="metric-card"><span>${t}${state.preview ? '（預覽）' : ''}</span><strong>${v}${d}</strong><small>${s}</small></div>`).join('');
  }

  // ---------- View A 弱點熱圖 ----------
  const heat = {W: 1000, left: 178, top: 40, rowH: 44, right: 6};
  heat.cellW = (heat.W - heat.left - heat.right) / 18;
  heat.H = heat.top + heat.rowH * MAX + 6;
  const heatSvg = d3.select('#heatmap').append('svg').attr('viewBox', `0 0 ${heat.W} ${heat.H}`).attr('role', 'img').attr('aria-label', '弱點熱圖');
  const heatCols = heatSvg.append('g');
  const heatRows = heatSvg.append('g');
  const heatCells = heatSvg.append('g');
  const heatFocus = heatSvg.append('g').attr('pointer-events', 'none');

  document.querySelector('#heat-legend').innerHTML = LEVELS.map(l => `<span><i class="sw" style="background:${l.fill}"></i>${l.label || '1×'} ${l.name}</span>`).join('');

  function renderHeatmap(an) {
    const cx = a => heat.left + a * heat.cellW;
    const cy = i => heat.top + i * heat.rowH;

    // 欄標（攻擊屬性），可點選
    heatCols.selectAll('g.col').data(TYPES, d => d.key).join(enter => {
      const g = enter.append('g').attr('class', 'col').style('cursor', 'pointer');
      g.append('rect').attr('fill', 'transparent');
      g.append('text').attr('text-anchor', 'middle').attr('font-size', 12);
      return g;
    })
      .on('click', (e, d, i) => toggleType(TYPES.indexOf(d)))
      .each(function (d, a) {
        const g = d3.select(this);
        g.select('rect').attr('x', cx(a)).attr('y', 0).attr('width', heat.cellW).attr('height', heat.top - 4);
        g.select('text').attr('x', cx(a) + heat.cellW / 2).attr('y', heat.top - 12).text(d.zh)
          .attr('font-weight', state.focusType === a ? 800 : 500).attr('fill', state.focusType === a ? '#17243a' : '#66788c');
      });
    heatSvg.selectAll('text.col-caption').data([0]).join('text').attr('class', 'col-caption')
      .attr('x', 6).attr('y', heat.top - 12).attr('font-size', 11).attr('fill', '#8191a3').text('攻擊屬性 →');

    // 列標（隊員）
    const rows = d3.range(MAX).map(i => ({i, p: an.members[i]}));
    const rowG = heatRows.selectAll('g.row').data(rows, d => d.i).join(enter => {
      const g = enter.append('g').attr('class', 'row').style('cursor', 'pointer');
      g.append('rect').attr('class', 'row-hit').attr('fill', 'transparent');
      g.append('image').attr('width', 34).attr('height', 34);
      g.append('text').attr('class', 'nm').attr('font-size', 13).attr('font-weight', 700);
      g.append('text').attr('class', 'tp').attr('font-size', 10.5).attr('fill', '#7a889a');
      return g;
    });
    rowG.on('click', (e, d) => { if (!d.p) return; state.focusMember = state.focusMember === d.i ? null : d.i; update({skipWhatif: true}); });
    rowG.each(function (d) {
      const g = d3.select(this);
      const y = cy(d.i);
      const isPreview = state.preview && state.preview.slot === d.i;
      g.select('.row-hit').attr('x', 0).attr('y', y).attr('width', heat.left - 4).attr('height', heat.rowH);
      g.select('image').attr('x', 2).attr('y', y + 5).attr('href', d.p ? imgPath(d.p.id) : null).attr('display', d.p ? null : 'none')
        .on('error', function () { d3.select(this).attr('display', 'none'); });
      g.select('.nm').attr('x', 42).attr('y', y + 20).text(d.p ? (isPreview ? '▸ ' : '') + d.p.zh : '（空位）')
        .attr('fill', d.p ? (isPreview ? '#8a5a00' : '#17243a') : '#a4b0be');
      g.select('.tp').attr('x', 42).attr('y', y + 35).text(d.p ? (isPreview ? '預覽替換 · ' : '') + typeLabel(d.p) : '');
    });

    // 格子
    const cells = [];
    an.perType.forEach(t => t.cells.forEach(c => cells.push({a: t.a, slot: c.slot, p: c.p, m: c.m})));
    const dimmed = d => state.focusMember != null && d.slot !== state.focusMember;
    const cellG = heatCells.selectAll('g.cell').data(cells, d => `${d.slot}-${d.a}`).join(
      enter => {
        const g = enter.append('g').attr('class', 'cell').style('cursor', 'pointer');
        g.append('rect').attr('rx', 4).attr('fill', '#efefef');
        g.append('text').attr('text-anchor', 'middle').attr('font-size', 13).attr('font-weight', 700).attr('pointer-events', 'none');
        return g;
      },
      update => update,
      exit => exit.transition().duration(200).style('opacity', 0).remove()
    );
    cellG.on('mousemove', (e, d) => {
      const parts = d.p.t.map(s => `${typeName(s)} ${fmt(CHART[d.a][s])}`).join(' × ');
      showTip(e, `<strong>${typeName(d.a)}</strong> 攻擊 <strong>${d.p.zh}</strong><br>${typeLabel(d.p)}<br>${parts} = <strong>${fmt(d.m)}</strong>（${level(d.m).name}）`);
    }).on('mouseleave', hideTip)
      .on('click', (e, d) => toggleType(d.a));
    cellG.each(function (d) {
      const g = d3.select(this);
      const lv = level(d.m);
      g.select('rect').attr('x', cx(d.a) + 1).attr('y', cy(d.slot) + 2).attr('width', heat.cellW - 2).attr('height', heat.rowH - 4)
        .transition().duration(350).attr('fill', lv.fill).attr('opacity', dimmed(d) ? 0.25 : 1);
      g.select('text').attr('x', cx(d.a) + heat.cellW / 2).attr('y', cy(d.slot) + heat.rowH / 2 + 5).text(lv.label)
        .attr('fill', lv.ink).attr('opacity', dimmed(d) ? 0.35 : 1);
    });

    // 標示：點選的屬性欄、點選的隊員列、預覽列
    const marks = [];
    if (state.focusType != null) marks.push({k: 'col', x: cx(state.focusType), y: heat.top - 2, w: heat.cellW, h: heat.rowH * Math.max(an.members.length, 1) + 4, dash: null, c: '#17243a'});
    if (state.focusMember != null && an.members[state.focusMember]) marks.push({k: 'row', x: 0, y: cy(state.focusMember), w: heat.W - heat.right, h: heat.rowH, dash: null, c: '#17243a'});
    if (state.preview) marks.push({k: 'prev', x: 0, y: cy(state.preview.slot), w: heat.W - heat.right, h: heat.rowH, dash: '5 4', c: '#c08a00'});
    heatFocus.selectAll('rect').data(marks, d => d.k).join('rect').attr('fill', 'none').attr('rx', 6).attr('stroke-width', 2)
      .attr('stroke', d => d.c).attr('stroke-dasharray', d => d.dash)
      .attr('x', d => d.x).attr('y', d => d.y).attr('width', d => d.w).attr('height', d => d.h);

    if (!an.members.length) heatCells.selectAll('*').remove();
  }

  const fmt = m => m === 0.5 ? '½' : m === 0.25 ? '¼' : `${m}×`;

  function toggleType(a) {
    state.focusType = state.focusType === a ? null : a;
    update({skipWhatif: true});
  }

  // ---------- View B 全隊弱點總表（單位方塊堆疊） ----------
  const wb = {W: 600, H: 410, left: 34, right: 8, top: 18, bottom: 64};
  const wbSvg = d3.select('#weakbar').append('svg').attr('viewBox', `0 0 ${wb.W} ${wb.H}`).attr('role', 'img').attr('aria-label', '全隊弱點總表');
  const wbY = d3.scaleLinear().domain([-MAX, MAX]).range([wb.H - wb.bottom, wb.top]);
  const wbGrid = wbSvg.append('g');
  const wbHit = wbSvg.append('g');
  const wbBlocks = wbSvg.append('g');
  const wbAnno = wbSvg.append('g').attr('pointer-events', 'none');
  const wbXAxis = wbSvg.append('g').attr('class', 'axis');

  // y 軸格線與文字
  wbGrid.selectAll('line').data(d3.range(-MAX, MAX + 1, 1)).join('line')
    .attr('x1', wb.left).attr('x2', wb.W - wb.right).attr('y1', d => wbY(d)).attr('y2', d => wbY(d))
    .attr('stroke', d => d === 0 ? '#9aa8b8' : '#eef1f5');
  wbGrid.selectAll('text').data([-6, -3, 3, 6]).join('text').attr('x', wb.left - 6).attr('y', d => wbY(d) + 4)
    .attr('text-anchor', 'end').attr('font-size', 10).attr('fill', '#8191a3').text(d => Math.abs(d));
  wbGrid.append('text').attr('x', wb.left + 4).attr('y', wbY(5.6)).attr('font-size', 10).attr('fill', '#8191a3').text('怕 ↑');
  wbGrid.append('text').attr('x', wb.left + 4).attr('y', wbY(-5.6)).attr('font-size', 10).attr('fill', '#8191a3').text('抗 ↓');
  wbGrid.append('line').attr('x1', wb.left).attr('x2', wb.W - wb.right).attr('y1', wbY(3)).attr('y2', wbY(3))
    .attr('stroke', '#b0302f').attr('stroke-dasharray', '4 4');
  wbGrid.append('text').attr('x', wb.left + 4).attr('y', wbY(3) - 4).attr('text-anchor', 'start').attr('font-size', 10).attr('fill', '#8a2a22').text('危險線：3 隻');

  function typeOrder(an) {
    const order = d3.range(18);
    if (state.sort === 'risk') {
      order.sort((x, y) => d3.descending(an.perType[x].exposure, an.perType[y].exposure) ||
        d3.descending(an.perType[x].weak.length, an.perType[y].weak.length) || x - y);
    }
    return order;
  }

  function renderWeakbar(an) {
    const order = typeOrder(an);
    const x = d3.scaleBand().domain(order).range([wb.left, wb.W - wb.right]).padding(0.18);
    const unit = wbY(0) - wbY(1);

    wbXAxis.attr('transform', `translate(0,${wb.H - wb.bottom + 4})`)
      .transition().duration(400)
      .call(d3.axisBottom(x).tickSize(0).tickFormat(a => typeName(a)))
      .call(g => g.select('.domain').remove());
    tiltLabels(wbXAxis);
    wbXAxis.selectAll('text').attr('font-weight', a => state.focusType === a ? 800 : 400).attr('fill', a => state.focusType === a ? '#17243a' : '#66788c');

    // 每欄一個透明的點擊區（比方塊大，好點）
    wbHit.selectAll('rect').data(d3.range(18), a => a).join('rect').attr('fill', a => state.focusType === a ? '#f1eefc' : 'transparent')
      .attr('y', wb.top).attr('height', wb.H - wb.bottom - wb.top + 52).attr('width', x.step()).style('cursor', 'pointer')
      .on('click', (e, a) => toggleType(a))
      .on('mousemove', (e, a) => {
        const t = an.perType[a];
        showTip(e, `<strong>${typeName(a)}</strong> 攻擊整隊<br>怕：${t.weak.length} 隻${t.weak.length ? '（' + t.weak.map(c => `${c.p.zh} ${fmt(c.m)}`).join('、') + '）' : ''}<br>抗：${t.resist.length} 隻${t.resist.length ? '（' + t.resist.map(c => `${c.p.zh} ${fmt(c.m)}`).join('、') + '）' : ''}`);
      })
      .on('mouseleave', hideTip)
      .transition().duration(400).attr('x', a => x(a) - (x.step() - x.bandwidth()) / 2);

    // 方塊：怕的往上疊（4× 放最底），抗的往下疊（免疫放最底）
    const blocks = [];
    an.perType.forEach(t => {
      [...t.weak].sort((p, q) => q.m - p.m).forEach((c, k) => blocks.push({a: t.a, slot: c.slot, p: c.p, m: c.m, y0: k, dir: 1}));
      [...t.resist].sort((p, q) => p.m - q.m).forEach((c, k) => blocks.push({a: t.a, slot: c.slot, p: c.p, m: c.m, y0: k, dir: -1}));
    });
    wbBlocks.selectAll('rect').data(blocks, d => `${d.a}-${d.slot}`).join(
      enter => enter.append('rect').attr('rx', 3).attr('height', 0).attr('y', wbY(0)).attr('x', d => x(d.a)).attr('width', x.bandwidth()),
      update => update,
      exit => exit.transition().duration(250).attr('height', 0).attr('y', wbY(0)).remove()
    )
      .attr('pointer-events', 'none')
      .transition().duration(400)
      .attr('x', d => x(d.a)).attr('width', x.bandwidth())
      .attr('y', d => d.dir > 0 ? wbY(d.y0 + 1) + 1 : wbY(-d.y0) + 1)
      .attr('height', unit - 2)
      .attr('fill', d => level(d.m).fill)
      .attr('stroke', d => state.focusMember === d.slot ? '#17243a' : 'none').attr('stroke-width', 1.5)
      .attr('opacity', d => state.focusMember != null && state.focusMember !== d.slot ? 0.2 : 1);

    // 危險屬性標示
    const danger = an.perType.filter(t => t.weak.length >= 3);
    wbAnno.selectAll('text').data(danger, d => d.a).join('text').attr('text-anchor', 'middle').attr('font-size', 11).attr('font-weight', 800).attr('fill', '#8a2a22')
      .text('⚠').transition().duration(400).attr('x', d => x(d.a) + x.bandwidth() / 2).attr('y', d => wbY(d.weak.length) - 5);
  }
  document.querySelectorAll('[data-sort]').forEach(btn => btn.addEventListener('click', () => {
    state.sort = btn.dataset.sort;
    document.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('selected', b === btn));
    update({skipWhatif: true});
  }));

  // ---------- View C 本系攻擊打點 ----------
  const cv = {W: 600, H: 410, left: 30, right: 8, top: 18, bottom: 64};
  const cvSvg = d3.select('#coverage').append('svg').attr('viewBox', `0 0 ${cv.W} ${cv.H}`).attr('role', 'img').attr('aria-label', '本系攻擊打點');
  const cvX = d3.scaleBand().domain(d3.range(18)).range([cv.left, cv.W - cv.right]).padding(0.18);
  const cvY = d3.scaleLinear().domain([0, MAX]).range([cv.H - cv.bottom, cv.top]);
  const cvGrid = cvSvg.append('g');
  const cvHit = cvSvg.append('g');
  const cvBlocks = cvSvg.append('g');
  const cvAnno = cvSvg.append('g').attr('pointer-events', 'none');
  const cvXAxis = cvSvg.append('g').attr('class', 'axis').attr('transform', `translate(0,${cv.H - cv.bottom + 4})`);
  cvGrid.selectAll('line').data(d3.range(0, MAX + 1)).join('line').attr('x1', cv.left).attr('x2', cv.W - cv.right)
    .attr('y1', d => cvY(d)).attr('y2', d => cvY(d)).attr('stroke', d => d === 0 ? '#9aa8b8' : '#eef1f5');
  cvGrid.selectAll('text').data([0, 3, 6]).join('text').attr('x', cv.left - 6).attr('y', d => cvY(d) + 4)
    .attr('text-anchor', 'end').attr('font-size', 10).attr('fill', '#8191a3').text(d => d);
  cvGrid.append('text').attr('x', cv.left).attr('y', cv.top - 6).attr('font-size', 10).attr('fill', '#8191a3').text('能剋制的隊員數 · 下方為防守屬性');

  function renderCoverage(an) {
    const unit = cvY(0) - cvY(1);
    cvXAxis.call(d3.axisBottom(cvX).tickSize(0).tickFormat(a => typeName(a))).call(g => g.select('.domain').remove());
    tiltLabels(cvXAxis);
    cvXAxis.selectAll('text').attr('font-weight', a => state.focusType === a ? 800 : 400).attr('fill', a => state.focusType === a ? '#17243a' : '#66788c');

    cvHit.selectAll('rect').data(d3.range(18)).join('rect').attr('x', a => cvX(a) - (cvX.step() - cvX.bandwidth()) / 2)
      .attr('y', cv.top).attr('width', cvX.step()).attr('height', cv.H - cv.bottom - cv.top + 52)
      .attr('fill', a => state.focusType === a ? '#f1eefc' : 'transparent').style('cursor', 'pointer')
      .on('click', (e, a) => toggleType(a))
      .on('mousemove', (e, a) => {
        const h = an.coverage[a].hitters;
        showTip(e, `對手是 <strong>${typeName(a)}</strong> 屬性時<br>${h.length ? '能用本系招式打 2 倍：' + h.map(x => x.p.zh).join('、') : '整隊本系招式都打不出 2 倍'}`);
      })
      .on('mouseleave', hideTip);

    const blocks = [];
    an.coverage.forEach(c => c.hitters.forEach((h, k) => blocks.push({a: c.a, slot: h.slot, k})));
    cvBlocks.selectAll('rect').data(blocks, d => `${d.a}-${d.slot}`).join(
      enter => enter.append('rect').attr('rx', 3).attr('x', d => cvX(d.a)).attr('width', cvX.bandwidth()).attr('y', cvY(0)).attr('height', 0),
      update => update,
      exit => exit.transition().duration(250).attr('y', cvY(0)).attr('height', 0).remove()
    ).attr('pointer-events', 'none').attr('fill', OFFENSE)
      .transition().duration(400)
      .attr('y', d => cvY(d.k + 1) + 1).attr('height', unit - 2)
      .attr('stroke', d => state.focusMember === d.slot ? '#17243a' : 'none').attr('stroke-width', 1.5)
      .attr('opacity', d => state.focusMember != null && state.focusMember !== d.slot ? 0.2 : 1);

    const gaps = an.members.length ? an.coverage.filter(c => c.hitters.length === 0) : [];
    cvAnno.selectAll('text').data(gaps, d => d.a).join('text').attr('text-anchor', 'middle').attr('font-size', 13).attr('font-weight', 800)
      .attr('fill', '#b0302f').attr('x', d => cvX(d.a) + cvX.bandwidth() / 2).attr('y', cvY(0) - 6).text('✕');
  }

  // ---------- 說明列（目前點選的屬性或隊員） ----------
  function renderFocusInfo(an) {
    const el = document.querySelector('#focus-info');
    const list = cs => cs.map(c => `${c.p.zh} ${fmt(c.m)}`).join('、');
    if (state.focusType != null) {
      const t = an.perType[state.focusType];
      const h = an.coverage[state.focusType].hitters;
      el.innerHTML = `<strong>${typeName(state.focusType)}</strong>　怕：${t.weak.length} 隻${t.weak.length ? `（${list(t.weak)}）` : ''}；抗：${t.resist.length} 隻${t.resist.length ? `（${list(t.resist)}）` : ''}。<br>本系能剋制${typeName(state.focusType)}屬性的：${h.length ? h.map(x => x.p.zh).join('、') : '沒有'}。<a href="#" data-clear>✕ 取消</a>`;
    } else if (state.focusMember != null && an.members[state.focusMember]) {
      const p = an.members[state.focusMember];
      const weak = an.perType.filter(t => t.cells[state.focusMember].m > 1).map(t => `${typeName(t.a)} ${fmt(t.cells[state.focusMember].m)}`);
      const res = an.perType.filter(t => t.cells[state.focusMember].m < 1).map(t => `${typeName(t.a)} ${fmt(t.cells[state.focusMember].m)}`);
      const hits = an.coverage.filter(c => c.hitters.some(h => h.slot === state.focusMember)).map(c => typeName(c.a));
      el.innerHTML = `<strong>${p.zh}</strong>（${typeLabel(p)}）　怕：${weak.join('、') || '無'}；抗：${res.join('、') || '無'}。<br>本系可剋制：${hits.join('、') || '無'}。<a href="#" data-clear>✕ 取消</a>`;
    } else {
      el.textContent = '點熱圖的欄（屬性）或列（隊員），其他圖會一起標示。';
    }
    el.querySelector('[data-clear]')?.addEventListener('click', e => {
      e.preventDefault(); state.focusType = null; state.focusMember = null; update({skipWhatif: true});
    });
  }

  // ---------- What-if 替換建議（分析元件） ----------
  const slotSelect = document.querySelector('#whatif-slot');
  const optFinal = document.querySelector('#opt-final');
  const optLegend = document.querySelector('#opt-legend');
  slotSelect.addEventListener('change', () => { state.whatifSlot = +slotSelect.value; state.pickedCombo = null; renderWhatif(analyze(state.team)); });
  [optFinal, optLegend].forEach(o => o.addEventListener('change', () => { state.pickedCombo = null; renderWhatif(analyze(state.team)); }));

  const wi = {W: 1000, left: 150, right: 330, rowH: 30, top: 26, pad: 40};

  function candidateCombos(base) {
    const slot = state.whatifSlot;
    const current = byId.get(state.team[slot]);
    const inTeam = new Set(state.team.map(id => byId.get(id).species));
    const pool = ROSTER.filter(p => !p.battleOnly && (!optFinal.checked || p.final) && (!optLegend.checked || !p.legend) && !inTeam.has(p.species));
    const groups = d3.group(pool, p => [...p.t].sort((x, y) => x - y).join('-'));
    const currentKey = current ? [...current.t].sort((x, y) => x - y).join('-') : null;
    const out = [];
    for (const [key, list] of groups) {
      if (key === currentKey) continue;
      const rep = list[0];
      const team = [...state.team];
      if (slot < team.length) team[slot] = rep.id; else team.push(rep.id);
      const an = analyze(team);
      const members = [...list].sort((p, q) => d3.sum(q.stats) - d3.sum(p.stats));
      out.push({key, types: rep.t, members, team, an, d: an.risk - base.risk});
    }
    out.sort((p, q) => d3.ascending(p.an.risk, q.an.risk) || d3.ascending(p.an.danger, q.an.danger) ||
      d3.descending(p.an.covered, q.an.covered) || d3.descending(p.members.length, q.members.length));
    return out.slice(0, 12);
  }

  function renderWhatif(base) {
    // 位置選單
    const opts = state.team.map((id, i) => `<option value="${i}">第 ${i + 1} 格：替換 ${byId.get(id).zh}</option>`);
    if (state.team.length < MAX) opts.push(`<option value="${state.team.length}">第 ${state.team.length + 1} 格：新增一隻（空位）</option>`);
    slotSelect.innerHTML = opts.join('');
    state.whatifSlot = Math.min(state.whatifSlot, state.team.length >= MAX ? MAX - 1 : state.team.length);
    slotSelect.value = state.whatifSlot;

    const box = d3.select('#whatif');
    box.selectAll('*').remove();
    const picks = document.querySelector('#whatif-picks');
    picks.innerHTML = '';
    if (!state.team.length) { box.append('div').attr('class', 'viz-empty').text('先加入至少一隻隊員，才能計算替換建議。'); return; }

    const combos = candidateCombos(base);
    if (!combos.length) { box.append('div').attr('class', 'viz-empty').text('沒有符合篩選條件的候選。'); return; }

    const H = wi.top + combos.length * wi.rowH + 10;
    const svg = box.append('svg').attr('viewBox', `0 0 ${wi.W} ${H}`).attr('role', 'img').attr('aria-label', '替換建議排名');
    const ext = d3.max(combos, c => Math.abs(c.d)) || 1;
    const x = d3.scaleLinear().domain([-Math.max(ext, 1), Math.max(ext, 1)]).range([wi.left + wi.pad, wi.W - wi.right]).nice();
    const y = (k) => wi.top + k * wi.rowH;

    svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', wi.top - 6).attr('y2', H - 6).attr('stroke', '#9aa8b8');
    svg.append('text').attr('x', x(0) - 6).attr('y', 12).attr('text-anchor', 'end').attr('font-size', 10.5).attr('fill', '#1d4f91').text('← 曝險下降（變好）');
    svg.append('text').attr('x', x(0) + 6).attr('y', 12).attr('font-size', 10.5).attr('fill', '#8a2a22').text('曝險上升（變差）→');
    svg.append('text').attr('x', wi.W - wi.right + 14).attr('y', 12).attr('font-size', 10.5).attr('fill', '#8191a3').text('替換後：危險屬性 · 本系打點 · 代表寶可夢');

    const row = svg.selectAll('g.combo').data(combos).join('g').attr('class', 'combo').style('cursor', 'pointer');
    row.append('rect').attr('x', 0).attr('y', (d, k) => y(k)).attr('width', wi.W).attr('height', wi.rowH)
      .attr('fill', d => d.key === state.pickedCombo ? '#f1eefc' : 'transparent');
    row.append('text').attr('x', wi.left - 10).attr('y', (d, k) => y(k) + 19).attr('text-anchor', 'end').attr('font-size', 13).attr('font-weight', 700)
      .attr('fill', '#17243a').text(d => d.types.map(typeName).join(' / '));
    row.append('rect').attr('rx', 4).attr('height', wi.rowH - 10).attr('y', (d, k) => y(k) + 5)
      .attr('x', d => Math.min(x(0), x(d.d))).attr('width', d => Math.max(2, Math.abs(x(d.d) - x(0))))
      .attr('fill', d => d.d < 0 ? '#4f8fdc' : d.d > 0 ? '#f4a3a0' : '#c9d1db');
    row.append('text').attr('y', (d, k) => y(k) + 19).attr('font-size', 12).attr('font-weight', 700).attr('fill', '#17243a')
      .attr('x', d => d.d < 0 ? x(d.d) - 5 : x(Math.max(d.d, 0)) + 5).attr('text-anchor', d => d.d < 0 ? 'end' : 'start')
      .text(d => `${d.d > 0 ? '+' : ''}${d.d}`);
    row.append('text').attr('x', wi.W - wi.right + 14).attr('y', (d, k) => y(k) + 19).attr('font-size', 11.5).attr('fill', '#4d5f7a')
      .text(d => `危險 ${base.danger}→${d.an.danger} · 打點 ${base.covered}→${d.an.covered} · ${d.members.slice(0, 2).map(p => p.zh).join('、')}${d.members.length > 2 ? ` 等 ${d.members.length} 隻` : ''}`);

    row.on('mouseenter', (e, d) => {
      const slot = state.whatifSlot;
      state.preview = {slot, team: d.team};
      update({skipWhatif: true});
    }).on('mouseleave', () => { state.preview = null; update({skipWhatif: true}); })
      .on('click', (e, d) => { state.pickedCombo = d.key; renderWhatif(analyze(state.team)); });

    // 點選屬性組合後，列出可選的寶可夢
    const picked = combos.find(c => c.key === state.pickedCombo);
    if (picked) {
      picks.innerHTML = `<div><strong>${picked.types.map(typeName).join(' / ')}</strong>：點一隻放進第 ${state.whatifSlot + 1} 格（依種族值總和排序）</div><div class="picks"></div>`;
      const wrap = picks.querySelector('.picks');
      picked.members.slice(0, 30).forEach(p => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `<img alt="" src="${imgPath(p.id)}">${p.zh}<small style="color:#8191a3">　${d3.sum(p.stats)}</small>`;
        b.querySelector('img').addEventListener('error', e => { e.target.style.visibility = 'hidden'; });
        b.addEventListener('click', () => putMember(p.id, state.whatifSlot));
        wrap.append(b);
      });
    }
  }

  // ---------- 接收其他模組的隊伍（若在同一頁共用 VisualDex.state） ----------
  document.addEventListener('visualdex:state', e => {
    const team = (e.detail.team || []).filter(id => byId.has(id)).slice(0, MAX);
    if (team.join(',') !== state.team.join(',')) { state.team = team; update(); }
  });

  document.addEventListener('visualdex:language', () => update({skipWhatif: true}));

  // ---------- 啟動 ----------
  state.team = loadTeam();
  statusEl.textContent = `資料載入完成：《劍／盾》可用寶可夢／型態 ${DATA.meta.pokemon} 筆、18 種屬性。隊伍會記在網址（#team=…），可以直接分享給組員。`;
  saveTeam();
  update();
})();
