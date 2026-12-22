// AC1 戰鬥定位與能力分析
// 資料：專案共用的 PokéAPI 離線資料包（VisualDex.table），只用預設型態（is_default = 1）。
(() => {
  'use strict';

  // ---------- 常數 ----------
  const ZH = 4; // languages.csv：4 = zh-hant
  const STATS = [
    { id: 1, key: 'hp',  label: 'HP' },
    { id: 2, key: 'atk', label: '攻擊' },
    { id: 3, key: 'def', label: '防禦' },
    { id: 4, key: 'spa', label: '特攻' },
    { id: 5, key: 'spd', label: '特防' },
    { id: 6, key: 'spe', label: '速度' }
  ];
  const AXIS_OPTIONS = [...STATS, { key: 'total', label: '種族值總和' }];
  const LABEL = Object.fromEntries(AXIS_OPTIONS.map(s => [s.key, s.label]));
  // 定位是類別資料，用色相（identity channel）編碼；Okabe-Ito 色盲友善配色
  const ROLES = [
    { key: 'physical', label: '物理輸出', color: '#D55E00' },
    { key: 'special',  label: '特殊輸出', color: '#0072B2' },
    { key: 'tank',     label: '防禦型',   color: '#009E73' },
    { key: 'speed',    label: '高速型',   color: '#CC79A7' }
  ];
  const ROLE = Object.fromEntries(ROLES.map(r => [r.key, r]));
  // 比較槽：顏色 + 線型重複編碼，避免只靠顏色區分
  const SLOTS = [
    { color: '#17243a', dash: null,  css: 'solid' },
    { color: '#E69F00', dash: '7 4', css: 'dashed' },
    { color: '#7b4fb0', dash: '2 3', css: 'dotted' }
  ];
  const GEN_NAMES = ['', '第一世代', '第二世代', '第三世代', '第四世代', '第五世代', '第六世代', '第七世代', '第八世代', '第九世代'];
  const STAT_MAX = 255;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 本機立繪：由專案根目錄執行 py scripts/setup.py --images-only 下載；用 pokemon.id（不是 species_id）
  const imgPath = id => `../../assets/images/pokemon/${id}.png`;
  // 圖片不存在時改顯示編號佔位，不用其他型態的圖代替
  function thumbHTML(d, cls) {
    return `<span class="thumb ${cls}"><img src="${imgPath(d.id)}" alt="${esc(d.name)}" loading="lazy"
      onerror="this.remove()"><b>#${d.speciesId}</b></span>`;
  }

  // ---------- 狀態 ----------
  const state = {
    q: '', type: '', gen: '', legend: 'all', finalOnly: true,
    roles: new Set(ROLES.map(r => r.key)),
    brush: new Map(),   // 平行座標框選：key -> [lo, hi]
    selected: [],       // 比較中的 pokemon id，最多 3 個
    x: 'atk', y: 'spa',
    hover: null         // 滑鼠目前指到的 pokemon id
  };
  let ALL = [];
  let byId = new Map();
  let filtered = [];   // 符合篩選條件的寶可夢
  let shown = [];      // 實際畫在圖上的 = 符合篩選 + 已選取（選了就一定看得到）

  const statusEl = document.getElementById('ac1-status');
  const tip = d3.select('#tooltip');

  // ---------- 資料 ----------
  function loadData() {
    if (!window.VisualDex || !VisualDex.hasTable || !VisualDex.hasTable('pokemon_stats')) {
      return fail('找不到本機資料包。請在專案根目錄執行：py scripts/setup.py');
    }
    const pokemon = VisualDex.table('pokemon').filter(d => d.is_default === 1);
    const speciesRows = VisualDex.table('pokemon_species');
    const species = new Map(speciesRows.map(d => [d.id, d]));
    const hasChild = new Set(speciesRows.map(d => d.evolves_from_species_id).filter(v => v != null));
    const names = new Map(VisualDex.table('pokemon_species_names')
      .filter(d => d.local_language_id === ZH).map(d => [d.pokemon_species_id, d.name]));
    const typeNames = new Map(VisualDex.table('type_names')
      .filter(d => d.local_language_id === ZH).map(d => [d.type_id, d.name]));
    const typesBy = d3.group(VisualDex.table('pokemon_types'), d => d.pokemon_id);
    const statsBy = d3.group(VisualDex.table('pokemon_stats'), d => d.pokemon_id);

    const out = [];
    for (const p of pokemon) {
      const s = species.get(p.species_id);
      const st = statsBy.get(p.id);
      if (!s || !st) continue;
      const r = {
        id: p.id, speciesId: p.species_id, identifier: String(p.identifier),
        name: names.get(p.species_id) || String(p.identifier),
        gen: s.generation_id,
        legendary: Boolean(s.is_legendary || s.is_mythical),
        final: !hasChild.has(p.species_id)
      };
      for (const S of STATS) r[S.key] = (st.find(d => d.stat_id === S.id) || {}).base_stat || 0;
      r.total = d3.sum(STATS, S => r[S.key]);
      r.types = (typesBy.get(p.id) || []).slice().sort((a, b) => a.slot - b.slot).map(d => d.type_id);
      r.typeLabel = r.types.map(t => typeNames.get(t) || '?').join(' / ');
      out.push(r);
    }

    // 衍生屬性：戰鬥定位。四個分數各自標準化（z-score）後取最大者。
    const raw = {
      physical: d => d.atk,
      special:  d => d.spa,
      tank:     d => (d.hp + d.def + d.spd) / 3,
      speed:    d => d.spe
    };
    out.forEach(d => { d.z = {}; });
    for (const k of Object.keys(raw)) {
      const m = d3.mean(out, raw[k]);
      const sd = d3.deviation(out, raw[k]) || 1;
      out.forEach(d => { d.z[k] = (raw[k](d) - m) / sd; });
    }
    out.forEach(d => {
      d.role = ROLES.map(r => r.key).reduce((a, b) => (d.z[b] > d.z[a] ? b : a));
    });

    ALL = out;
    byId = new Map(ALL.map(d => [d.id, d]));
    return { typeNames };
  }

  function fail(msg) {
    statusEl.textContent = msg;
    statusEl.classList.add('error');
    return null;
  }

  // ---------- 篩選 ----------
  function passFilters(d, ignoreRole = false) {
    if (state.finalOnly && !d.final) return false;
    if (state.type && !d.types.includes(+state.type)) return false;
    if (state.gen && d.gen !== +state.gen) return false;
    if (state.legend === 'exclude' && d.legendary) return false;
    if (state.legend === 'only' && !d.legendary) return false;
    const q = state.q.trim().toLowerCase();
    if (q && !(d.name.toLowerCase().includes(q) || d.identifier.includes(q) || String(d.speciesId) === q)) return false;
    if (!ignoreRole && !state.roles.has(d.role)) return false;
    return true;
  }
  function inBrush(d) {
    for (const [k, [lo, hi]] of state.brush) if (d[k] < lo || d[k] > hi) return false;
    return true;
  }
  const isSel = d => state.selected.includes(d.id);
  const slotOf = d => SLOTS[state.selected.indexOf(d.id)];

  function buildFilters(typeNames) {
    const typeSel = d3.select('#f-type');
    for (let t = 1; t <= 18; t++) typeSel.append('option').attr('value', t).text(typeNames.get(t) || t);
    const genSel = d3.select('#f-gen');
    d3.range(1, (d3.max(ALL, d => d.gen) || 9) + 1)
      .forEach(g => genSel.append('option').attr('value', g).text(GEN_NAMES[g] || `第 ${g} 世代`));

    const roleBox = d3.select('#f-roles').selectAll('label').data(ROLES).join('label').attr('class', 'role-opt');
    roleBox.append('input').attr('type', 'checkbox').property('checked', true)
      .on('change', (e, r) => { e.target.checked ? state.roles.add(r.key) : state.roles.delete(r.key); update(); });
    roleBox.append('span').attr('class', 'sw').style('background', r => r.color);
    roleBox.append('span').text(r => r.label);
    roleBox.append('span').attr('class', 'n');

    const on = (id, ev, fn) => document.getElementById(id).addEventListener(ev, fn);
    setupSearch();
    on('f-type', 'change', e => { state.type = e.target.value; update(); });
    on('f-gen', 'change', e => { state.gen = e.target.value; update(); });
    on('f-legend', 'change', e => { state.legend = e.target.value; update(); });
    on('f-final', 'change', e => { state.finalOnly = e.target.checked; update(); });
    on('f-reset', 'click', () => {
      Object.assign(state, { q: '', type: '', gen: '', legend: 'all', finalOnly: true });
      state.roles = new Set(ROLES.map(r => r.key));
      document.getElementById('f-search').value = '';
      document.getElementById('f-type').value = '';
      document.getElementById('f-gen').value = '';
      document.getElementById('f-legend').value = 'all';
      document.getElementById('f-final').checked = true;
      d3.selectAll('#f-roles input').property('checked', true);
      clearBrush();
      closeSuggest();
      update();
    });
  }

  function updateFilterCounts() {
    const base = ALL.filter(d => passFilters(d, true));
    const counts = d3.rollup(base, v => v.length, d => d.role);
    d3.selectAll('#f-roles .n').text(r => counts.get(r.key) || 0);
    const brushed = state.brush.size ? filtered.filter(inBrush).length : null;
    document.getElementById('f-count').textContent =
      `符合條件：${filtered.length} 隻` + (brushed != null ? `（框選範圍內 ${brushed} 隻）` : '');
  }

  // ---------- 搜尋建議清單（輸入關鍵字，列出所有名稱含該字的寶可夢） ----------
  let sugIndex = -1;
  function highlight(name, q) {
    const i = name.toLowerCase().indexOf(q);
    if (i < 0) return esc(name);
    return esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + q.length)) + '</mark>' + esc(name.slice(i + q.length));
  }

  function setupSearch() {
    const input = document.getElementById('f-search');
    const box = document.getElementById('f-suggest');
    document.addEventListener('visualdex:language', () => {
      if (input.getAttribute('aria-expanded') === 'true') renderSuggest();
    });
    input.addEventListener('input', () => { state.q = input.value; sugIndex = -1; update(); renderSuggest(); });
    input.addEventListener('focus', renderSuggest);
    input.addEventListener('keydown', e => {
      const items = box.querySelectorAll('li');
      if (e.key === 'Escape') { closeSuggest(); return; }
      if (box.hidden || !items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); sugIndex = (sugIndex + 1) % items.length; }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sugIndex = (sugIndex - 1 + items.length) % items.length; }
      else if (e.key === 'Enter' && sugIndex >= 0) { e.preventDefault(); items[sugIndex].click(); return; }
      else return;
      items.forEach((li, i) => li.classList.toggle('active', i === sugIndex));
      items[sugIndex].scrollIntoView({ block: 'nearest' });
    });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('.search-wrap')) closeSuggest(); });
  }

  function closeSuggest() {
    document.getElementById('f-suggest').hidden = true;
    document.getElementById('f-search').setAttribute('aria-expanded', 'false');
  }

  function renderSuggest() {
    const q = state.q.trim().toLowerCase();
    if (!q) { closeSuggest(); return; }
    // 名稱開頭就符合的排前面，其餘依圖鑑編號排序
    const list = ALL.filter(d => d.name.toLowerCase().includes(q) || d.identifier.includes(q) || String(d.speciesId) === q)
      .sort((a, b) => (b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)) || (a.speciesId - b.speciesId));
    const box = d3.select('#f-suggest');
    box.select('.suggest-head').text(list.length
      ? `找到 ${list.length} 隻，點選加入／移出比較（最多 3 隻）`
      : '找不到符合的寶可夢');
    const items = box.select('ul').selectAll('li').data(list, d => d.id).join(enter => {
      const li = enter.append('li').attr('role', 'option');
      li.append('span').attr('class', 'sg-check');
      li.append('span').attr('class', 'sg-img');
      li.append('span').attr('class', 'sg-name');
      li.append('span').attr('class', 'role-pill');
      li.append('span').attr('class', 'sg-meta');
      return li;
    }).order();
    items.classed('selected', isSel).classed('active', (d, i) => i === sugIndex).attr('aria-selected', d => isSel(d))
      .on('mousedown', e => e.preventDefault()) // 點選時不讓輸入框失去焦點
      .on('click', (e, d) => {
        toggleSelect(d);
        renderSuggest();
        document.getElementById('f-search').select(); // 文字反白，直接輸入下一個名字即可取代
      });
    items.select('.sg-check').text(d => (isSel(d) ? '✓' : ''));
    items.select('.sg-img').html(d => thumbHTML(d, 'sg-thumb'));
    items.select('.sg-name').html(d => highlight(window.VisualDexI18n?.language === 'en'
      ? VisualDexI18n.translate(d.name) : d.name, q));
    items.select('.role-pill').style('background', d => ROLE[d.role].color).text(d => ROLE[d.role].label);
    items.select('.sg-meta').text(d => {
      const off = !passFilters(d) ? '｜篩選範圍外（選取後仍會顯示）' : '';
      return `#${d.speciesId}｜${d.typeLabel}${off}`;
    });
    box.attr('hidden', null);
    document.getElementById('f-search').setAttribute('aria-expanded', 'true');
  }

  // ---------- Tooltip ----------
  function showTip(event, d) {
    const role = ROLE[d.role];
    tip.html(`${thumbHTML(d, 'tip-thumb')}
      <strong>${d.name}</strong> <span class="muted">#${d.speciesId}</span>
      <span class="role-pill" style="background:${role.color}">${role.label}</span><br>
      <span class="muted">${d.typeLabel}｜${GEN_NAMES[d.gen] || ''}${d.legendary ? '｜傳說／幻之' : ''}</span>
      <table>${STATS.map(S => `<tr><td>${S.label}</td><td>${d[S.key]}</td></tr>`).join('')}
      <tr><td><b>總和</b></td><td><b>${d.total}</b></td></tr></table>`)
      .attr('hidden', null);
    moveTip(event);
  }
  function moveTip(event) {
    const node = tip.node();
    const w = node.offsetWidth, h = node.offsetHeight;
    let x = event.clientX + 14, y = event.clientY + 14;
    if (x + w > innerWidth - 8) x = event.clientX - w - 14;
    if (y + h > innerHeight - 8) y = event.clientY - h - 14;
    tip.style('left', `${x}px`).style('top', `${y}px`);
  }
  const hideTip = () => tip.attr('hidden', true);

  function toggleSelect(d) {
    const i = state.selected.indexOf(d.id);
    if (i >= 0) state.selected.splice(i, 1);
    else {
      state.selected.push(d.id);
      if (state.selected.length > 3) state.selected.shift(); // 超過 3 隻時移除最早加入的
      if (VisualDex.setState) VisualDex.setState({ pokemon_id: d.id });
    }
    update();
    drawCompare();
  }

  // ---------- 散佈圖 ----------
  const SC = { W: 760, H: 430, m: { t: 14, r: 22, b: 48, l: 56 } };
  SC.w = SC.W - SC.m.l - SC.m.r;
  SC.h = SC.H - SC.m.t - SC.m.b;
  let sc = {};

  function buildScatter() {
    const xs = d3.select('#x-stat'), ys = d3.select('#y-stat');
    for (const sel of [xs, ys]) {
      sel.selectAll('option').data(AXIS_OPTIONS).join('option').attr('value', d => d.key).text(d => d.label);
    }
    xs.property('value', state.x).on('change', e => { state.x = e.target.value; drawScatter(true); });
    ys.property('value', state.y).on('change', e => { state.y = e.target.value; drawScatter(true); });

    const svg = d3.select('#scatter').append('svg').attr('viewBox', `0 0 ${SC.W} ${SC.H}`)
      .attr('role', 'img').attr('aria-label', '寶可夢能力散佈圖，顏色代表戰鬥定位');
    const g = svg.append('g').attr('transform', `translate(${SC.m.l},${SC.m.t})`);
    sc = {
      gridX: g.append('g').attr('class', 'grid').attr('transform', `translate(0,${SC.h})`),
      gridY: g.append('g').attr('class', 'grid'),
      axX: g.append('g').attr('class', 'axis').attr('transform', `translate(0,${SC.h})`),
      axY: g.append('g').attr('class', 'axis'),
      dots: g.append('g'),
      labels: g.append('g').attr('pointer-events', 'none'),
      titleX: g.append('text').attr('class', 'axis-title').attr('x', SC.w / 2).attr('y', SC.h + 40).attr('text-anchor', 'middle'),
      titleY: g.append('text').attr('class', 'axis-title').attr('transform', 'rotate(-90)')
        .attr('x', -SC.h / 2).attr('y', -42).attr('text-anchor', 'middle'),
      x: d3.scaleLinear().range([0, SC.w]),
      y: d3.scaleLinear().range([SC.h, 0])
    };
  }

  function domainFor(key) {
    // 單項能力從 0 開始；總和範圍較集中，用資料範圍
    return key === 'total' ? d3.extent(ALL, d => d.total) : [0, d3.max(ALL, d => d[key])];
  }

  function drawScatter(animate = false) {
    const dur = animate ? 600 : 0;   // 換軸時用動畫轉場，方便追蹤同一個點
    sc.x.domain(domainFor(state.x)).nice();
    sc.y.domain(domainFor(state.y)).nice();
    sc.axX.transition().duration(dur).call(d3.axisBottom(sc.x).ticks(8));
    sc.axY.transition().duration(dur).call(d3.axisLeft(sc.y).ticks(7));
    sc.gridX.transition().duration(dur).call(d3.axisBottom(sc.x).ticks(8).tickSize(-SC.h).tickFormat(''));
    sc.gridY.transition().duration(dur).call(d3.axisLeft(sc.y).ticks(7).tickSize(-SC.w).tickFormat(''));
    sc.titleX.text(LABEL[state.x]);
    sc.titleY.text(LABEL[state.y]);

    sc.dots.selectAll('circle').data(shown, d => d.id).join(
      enter => enter.append('circle').attr('class', 'dot')
        .attr('cx', d => sc.x(d[state.x])).attr('cy', d => sc.y(d[state.y]))
        .on('mouseenter', showTip).on('mousemove', moveTip).on('mouseleave', hideTip)
        .on('click', (e, d) => toggleSelect(d)),
      update => update,
      exit => exit.remove()
    ).transition().duration(dur)
      .attr('cx', d => sc.x(d[state.x])).attr('cy', d => sc.y(d[state.y]));
    sc.labels.selectAll('text').transition().duration(dur)
      .attr('x', d => sc.x(d[state.x]) + 10).attr('y', d => sc.y(d[state.y]) - 9);
  }

  // ---------- 平行座標 ----------
  const PC = { W: 760, H: 430, m: { t: 30, r: 26, b: 14, l: 26 } };
  PC.w = PC.W - PC.m.l - PC.m.r;
  PC.h = PC.H - PC.m.t - PC.m.b;
  let pc = {};

  function buildPCP() {
    const svg = d3.select('#pcp').append('svg').attr('viewBox', `0 0 ${PC.W} ${PC.H}`)
      .attr('role', 'img').attr('aria-label', '六項種族值平行座標圖');
    const g = svg.append('g').attr('transform', `translate(${PC.m.l},${PC.m.t})`);
    const x = d3.scalePoint().domain(STATS.map(S => S.key)).range([0, PC.w]);
    // 六條軸共用同一個尺度（0–255），數值可以直接跨軸比較
    const y = d3.scaleLinear().domain([0, STAT_MAX]).range([PC.h, 0]).nice();
    const line = d => d3.line()(STATS.map(S => [x(S.key), y(d[S.key])]));
    pc = {
      g, x, y, line, brushes: [],
      lines: g.append('g').attr('fill', 'none').attr('pointer-events', 'none'), // 看得到的線
      hits: g.append('g').attr('fill', 'none')  // 看不見的寬感應區，讓滑鼠容易對到線
    };

    const axes = g.selectAll('.pcp-axis').data(STATS).join('g').attr('class', 'pcp-axis')
      .attr('transform', S => `translate(${x(S.key)},0)`);
    axes.append('g').attr('class', 'axis').each(function () { d3.select(this).call(d3.axisLeft(y).ticks(5)); });
    axes.append('text').attr('class', 'axis-title').attr('y', -12).attr('text-anchor', 'middle').text(S => S.label);
    axes.each(function (S) {
      const brush = d3.brushY().extent([[-12, 0], [12, PC.h]])
        .on('brush end', e => {
          if (e.selection) state.brush.set(S.key, [y.invert(e.selection[1]), y.invert(e.selection[0])]);
          else state.brush.delete(S.key);
          refreshHighlight();
          updateFilterCounts();
        });
      const bg = d3.select(this).append('g').attr('class', 'brush').call(brush);
      pc.brushes.push({ brush, bg });
    });
    document.getElementById('pcp-clear').addEventListener('click', clearBrush);
  }

  function clearBrush() {
    pc.brushes.forEach(({ brush, bg }) => bg.call(brush.move, null));
    state.brush.clear();
    refreshHighlight();
    updateFilterCounts();
  }

  function drawPCP() {
    pc.lines.selectAll('path').data(shown, d => d.id).join(enter => enter.append('path').attr('d', pc.line));
    pc.hits.selectAll('path').data(shown, d => d.id).join(
      enter => enter.append('path').attr('d', pc.line)
        .attr('stroke', 'transparent').attr('stroke-width', 9)
        .style('pointer-events', 'stroke').style('cursor', 'pointer')
        .on('mouseenter', (e, d) => { showTip(e, d); setHover(d.id); })
        .on('mousemove', moveTip)
        .on('mouseleave', () => { hideTip(); setHover(null); })
        .on('click', (e, d) => toggleSelect(d))
    );
  }

  function setHover(id) {
    state.hover = id;
    refreshHighlight(false);
  }

  // ---------- 突顯：框選與選取（保留定位顏色，改用外框、透明度、線寬） ----------
  function refreshHighlight(reorderHits = true) {
    const brushing = state.brush.size > 0;
    const on = d => !brushing || inBrush(d);
    const hov = d => d.id === state.hover;
    const order = (a, b) => (on(a) - on(b)) || (isSel(a) - isSel(b)); // SVG 後畫的在上層
    const orderWithHover = (a, b) => order(a, b) || (hov(a) - hov(b));

    sc.dots.selectAll('circle')
      .attr('fill', d => ROLE[d.role].color)
      .attr('fill-opacity', d => (isSel(d) ? 1 : on(d) ? 0.78 : 0.1))
      .attr('stroke', d => (isSel(d) ? slotOf(d).color : hov(d) ? '#17243a' : '#fff'))
      .attr('stroke-width', d => (isSel(d) ? 3 : hov(d) ? 2 : 0.6))
      .attr('r', d => (isSel(d) ? 7.5 : hov(d) ? 7 : 4.2))
      .sort(orderWithHover);

    sc.labels.selectAll('text').data(shown.filter(isSel), d => d.id).join('text')
      .attr('x', d => sc.x(d[state.x]) + 10).attr('y', d => sc.y(d[state.y]) - 9)
      .attr('font-size', 12).attr('font-weight', 700).attr('fill', '#17243a')
      .attr('stroke', '#fff').attr('stroke-width', 3).attr('paint-order', 'stroke')
      .text(d => (passFilters(d) ? d.name : `${d.name}（篩選外）`));

    pc.lines.selectAll('path')
      .attr('stroke', d => (isSel(d) ? slotOf(d).color : on(d) ? ROLE[d.role].color : '#b9c3cf'))
      .attr('stroke-opacity', d => (isSel(d) || hov(d) ? 1 : on(d) ? (brushing ? 0.55 : 0.25) : 0.06))
      .attr('stroke-width', d => (isSel(d) ? 3 : hov(d) ? 3.2 : 1.4))
      .attr('stroke-dasharray', d => (isSel(d) ? slotOf(d).dash : null))
      .sort(orderWithHover);
    // 感應區只依框選／選取排序；滑鼠移動時不重排，避免指到的線在游標下被換掉
    if (reorderHits) pc.hits.selectAll('path').sort(order);
  }

  // ---------- 比較：雷達圖 + 長條圖 ----------
  function drawCompare() {
    const sel = state.selected.map(id => byId.get(id)).filter(Boolean);

    const list = d3.select('#compare-list');
    list.selectAll('*').remove();
    if (!sel.length) {
      list.append('div').attr('class', 'cmp-empty')
        .text('點選散佈圖的點或平行座標的線，最多可加入 3 隻寶可夢比較。再點一次即可移除。');
    }
    sel.forEach((d, i) => {
      const item = list.append('div').attr('class', 'cmp-item');
      item.append('span').attr('class', 'cmp-key')
        .style('border-top-color', SLOTS[i].color).style('border-top-style', SLOTS[i].css);
      item.append('span').html(thumbHTML(d, 'cmp-thumb'));
      const txt = item.append('div');
      txt.append('strong').text(d.name);
      txt.append('span').attr('class', 'role-pill').style('background', ROLE[d.role].color).text(ROLE[d.role].label);
      txt.append('small').text(`#${d.speciesId}｜${d.typeLabel}｜總和 ${d.total}`);
      item.append('button').attr('type', 'button').attr('aria-label', `移除 ${d.name}`).text('✕')
        .on('click', () => toggleSelect(d));
    });

    drawRadar(sel);
    drawBars(sel);
  }

  function drawRadar(sel) {
    const W = 320, H = 290, R = 108, cx = W / 2, cy = H / 2 + 4;
    const root = d3.select('#radar');
    root.selectAll('*').remove();
    const svg = root.append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', '能力雷達圖');
    const g = svg.append('g').attr('transform', `translate(${cx},${cy})`);
    const r = d3.scaleLinear().domain([0, STAT_MAX]).range([0, R]);
    const angle = i => (i * 2 * Math.PI) / STATS.length; // 0 在 12 點鐘方向，順時針
    const shape = d3.lineRadial().angle((d, i) => angle(i)).radius(v => r(v)).curve(d3.curveLinearClosed);

    [50, 100, 150, 200, 255].forEach(v => {
      g.append('path').attr('d', shape(STATS.map(() => v))).attr('fill', 'none').attr('stroke', '#e3e9ef');
    });
    STATS.forEach((S, i) => {
      const a = angle(i);
      g.append('line').attr('x2', R * Math.sin(a)).attr('y2', -R * Math.cos(a)).attr('stroke', '#dde4ec');
      g.append('text').attr('x', (R + 17) * Math.sin(a)).attr('y', -(R + 17) * Math.cos(a))
        .attr('text-anchor', 'middle').attr('dominant-baseline', 'middle')
        .attr('font-size', 12).attr('font-weight', 700).attr('fill', '#41536a').text(S.label);
    });
    [100, 200].forEach(v => g.append('text').attr('x', 3).attr('y', -r(v)).attr('font-size', 9).attr('fill', '#9aa8b6').text(v));

    sel.forEach((d, i) => {
      g.append('path').attr('d', shape(STATS.map(S => d[S.key])))
        .attr('fill', SLOTS[i].color).attr('fill-opacity', 0.1)
        .attr('stroke', SLOTS[i].color).attr('stroke-width', 2.2).attr('stroke-dasharray', SLOTS[i].dash);
    });
  }

  function drawBars(sel) {
    const root = d3.select('#bars');
    root.selectAll('*').remove();
    if (!sel.length) return;
    const m = { t: 16, r: 34, b: 6, l: 44 };
    const W = 320, rowH = 10 + sel.length * 11, H = m.t + m.b + STATS.length * rowH;
    const svg = root.append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', '種族值數值比較');
    const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
    const x = d3.scaleLinear().domain([0, STAT_MAX]).range([0, W - m.l - m.r]);
    const y = d3.scaleBand().domain(STATS.map(S => S.key)).range([0, STATS.length * rowH]).paddingInner(0.25);
    const yi = d3.scaleBand().domain(d3.range(sel.length)).range([0, y.bandwidth()]).padding(0.12);

    g.append('text').attr('x', -m.l + 4).attr('y', -5).attr('font-size', 10).attr('fill', '#7d8b99')
      .text('種族值數值（長度比雷達圖的面積更容易精確比較）');
    const rows = g.selectAll('g.row').data(STATS).join('g').attr('class', 'row')
      .attr('transform', S => `translate(0,${y(S.key)})`);
    rows.append('text').attr('x', -8).attr('y', y.bandwidth() / 2).attr('text-anchor', 'end').attr('dominant-baseline', 'middle')
      .attr('font-size', 11).attr('font-weight', 700).attr('fill', '#41536a').text(S => S.label);
    rows.each(function (S) {
      const row = d3.select(this);
      sel.forEach((d, i) => {
        row.append('rect').attr('x', 0).attr('y', yi(i)).attr('height', yi.bandwidth())
          .attr('width', x(d[S.key])).attr('fill', SLOTS[i].color).attr('rx', 2);
        row.append('text').attr('x', x(d[S.key]) + 4).attr('y', yi(i) + yi.bandwidth() / 2)
          .attr('dominant-baseline', 'middle').attr('font-size', 9).attr('fill', '#41536a').text(d[S.key]);
      });
    });
  }

  // ---------- 更新流程 ----------
  function update() {
    filtered = ALL.filter(d => passFilters(d));
    const inFilter = new Set(filtered.map(d => d.id));
    shown = filtered.concat(state.selected.filter(id => !inFilter.has(id)).map(id => byId.get(id)).filter(Boolean));
    drawScatter(false);
    drawPCP();
    refreshHighlight();
    updateFilterCounts();
  }

  function init() {
    if (!window.d3) {
      document.getElementById('ac1-status').textContent = '找不到 D3，請確認 ../../vendor/d3.min.js 存在。';
      return;
    }
    const meta = loadData();
    if (!meta) return;
    buildFilters(meta.typeNames);
    buildScatter();
    buildPCP();
    update();
    drawCompare();
    const rev = String((window.VisualDexData && window.VisualDexData.revision) || '').slice(0, 7);
    statusEl.textContent = `資料載入完成：${ALL.length} 隻寶可夢（預設型態）${rev ? `，資料快照 ${rev}` : ''}。`;
  }

  init();
})();
