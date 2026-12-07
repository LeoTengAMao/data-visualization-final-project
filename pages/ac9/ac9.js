/* Interactive Gen8 AC9 view; PokéAPI-derived local snapshot preferred, curated demo fallback. */
(function() {
  'use strict';
  const E=window.AC9Engine, D=E?.DATA;
  if(!E||!D||!window.d3){document.body.insertAdjacentHTML('afterbegin','<p style="padding:15px;background:#fee">AC9 本機圖表資源載入失敗，請檢查 vendor/d3.v3.min.js。</p>');return;}
  const $=id=>document.getElementById(id);
  const TYPE_ZH={Normal:'一般',Fire:'火',Water:'水',Grass:'草',Electric:'電',Ice:'冰',Fighting:'格鬥',Poison:'毒',Ground:'地面',Flying:'飛行',Psychic:'超能力',Bug:'蟲',Rock:'岩石',Ghost:'幽靈',Dragon:'龍',Dark:'惡',Steel:'鋼',Fairy:'妖精'};
  const initialAttacker=D.roster.some(p=>p.id===445)?445:D.roster[0]?.id;
  const initialDefender=D.roster.some(p=>p.id===887)?887:(D.roster[1]||D.roster[0])?.id;
  if(!initialAttacker || !initialDefender){document.body.insertAdjacentHTML('afterbegin','<p style="padding:20px;color:#b00">AC9 沒有可用的劍盾資料，請重新執行 scripts/build_ac9_data.py。</p>');return;}
  const state={attacker:initialAttacker,defender:initialDefender,move:E.byId(initialAttacker).moves[0],item:'life-orb',selectedItems:['choice-band','life-orb','leftovers'],attackEv:252,speedEv:252,ownHpPercent:100,targetHpPercent:100,turns:4,filter:'all'};
  const allItems=D.items;
  const fmt=n=>Math.round(n).toLocaleString('zh-TW');
  const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const SEARCH_SAMPLE=6;
  function scenarioRoster(){
    const ids=[state.defender,887,823,748,530,635,445];
    const out=[],seen=new Set();
    for(const id of ids){const p=E.byId(id);if(p&&!seen.has(id)){out.push(p);seen.add(id);}if(out.length>=SEARCH_SAMPLE)break;}
    for(const p of D.roster){if(out.length>=SEARCH_SAMPLE)break;if(!seen.has(p.id)){out.push(p);seen.add(p.id);}}
    return out;
  }
  function filteredRoster(role){
    const search=$(role+'-search').value.trim().toLocaleLowerCase();
    if(!search)return D.roster;
    const current=state[role];
    const hits=D.roster.filter(p=>`${p.id} ${p.speciesId||''} ${p.name} ${p.en}`.toLocaleLowerCase().includes(search));
    const active=E.byId(current);
    return active&&!hits.some(p=>p.id===active.id)?[active,...hits]:hits;
  }
  const pct=n=>`${(n*100).toFixed(1)}%`;
  const opts=()=>({level:50,attackEv:state.attackEv,speedEv:state.speedEv,ownHpPercent:state.ownHpPercent,targetHpPercent:state.targetHpPercent,turns:state.turns});
  const svgRoot = (id, w, h) => { const s=d3.select('#'+id);s.selectAll('*').remove();return s.append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('role','img');};
  const elementFor = id => d3.select('#'+id);
  const tooltip = (id,html) => {
    const container=$(id);
    const t=d3.select(container).selectAll('.tooltip').data([1]);
    const el=t.enter().append('div').attr('class','tooltip');
    const node=container.querySelector('.tooltip');
    if(node)node.innerHTML=html;
    return {show:() => {if(node)node.style.opacity='1'},hide:()=>{if(node)node.style.opacity='0'}};
  };
  function showImage(imgId, fallbackId, id) {
    const img=$(imgId),fb=$(fallbackId);
    img.hidden=true;fb.hidden=false;
    img.onload=()=>{img.hidden=false;fb.hidden=true;};
    img.onerror=()=>{img.hidden=true;fb.hidden=false;};
    img.src=`../../assets/images/pokemon/${id}.png`; // available after running starter-v2 setup --images-only
  }
  function setOptions(select, values, selected, label) {
    select.innerHTML='';
    values.forEach(v=>{
      const o=document.createElement('option');o.value=v.id;o.textContent=label(v);o.selected=String(v.id)===String(selected);select.appendChild(o);
    });
  }
  function renderControls(full=false) {
    if(full){
      setOptions($('attacker'),filteredRoster('attacker'),state.attacker,p=>`#${p.speciesId||p.id} ${p.name} / ${p.en}`);
      setOptions($('defender'),filteredRoster('defender'),state.defender,p=>`#${p.speciesId||p.id} ${p.name} / ${p.en}`);
    }
    const atk=E.byId(state.attacker),foe=E.byId(state.defender);
    if(!atk.moves.includes(state.move))state.move=atk.moves[0];
    setOptions($('move'),atk.moves.map(id=>({id,move:D.moves[id]})).filter(x=>x.move),state.move,x=>`${x.move.name} · ${TYPE_ZH[x.move.type]||x.move.type} · 威力 ${x.move.power}`);
    const defenderMoves=foe.moves.map(id=>({id,move:D.moves[id]}));
    setOptions($('enemy-move'),defenderMoves,foe.enemyMove,x=>`${x.move.name} · ${TYPE_ZH[x.move.type]||x.move.type}`);
    $('attacker-title').textContent=atk.name;
    $('defender-title').textContent=foe.name;
    $('attacker-types').textContent=atk.types.map(t=>TYPE_ZH[t]||t).join(' / ');
    $('defender-types').textContent=foe.types.map(t=>TYPE_ZH[t]||t).join(' / ');
    $('attacker-ability').textContent=atk.abilities?.length?`可用特性：${atk.abilities.join('、')}（目前不計入戰鬥公式）`:'特性效果尚未納入計算';
    $('defender-ability').textContent=foe.abilities?.length?`可用特性：${foe.abilities.join('、')}（目前不計入戰鬥公式）`:'特性效果尚未納入計算';
    showImage('attacker-image','attacker-fallback',atk.id);
    showImage('defender-image','defender-fallback',foe.id);
  }
  function selectedComparators() {
    return state.selectedItems.map(id=>E.itemById(id)).filter(Boolean);
  }
  function itemMessage(text) {
    $('item-help').textContent=text;
  }
  function toggleItem(id,checked) {
    const selected=state.selectedItems.includes(id);
    if(checked && !selected) {
      if(state.selectedItems.length>=4) {
        itemMessage('最多比較 4 種道具。請先取消勾選另一種道具。');
        renderItemChoices(); return;
      }
      state.selectedItems.push(id); state.item=id;
    } else if(!checked && selected) {
      if(state.selectedItems.length===1) {
        itemMessage('至少保留 1 種道具，才能維持圖表顯示。');
        renderItemChoices(); return;
      }
      state.selectedItems=state.selectedItems.filter(x=>x!==id);
      if(state.item===id) state.item=state.selectedItems[0];
    }
    itemMessage('勾選 1–4 種道具進行比較，按「設為主要」顯示個別指標。');
    renderAll();
  }
  function selectItem(id) {
    if(!state.selectedItems.includes(id)) {
      toggleItem(id,true);
      return;
    }
    state.item=id; renderAll();
  }
  function renderItemChoices() {
    const container=$('item-options');container.textContent='';
    const selected=new Set(state.selectedItems);
    const query=$('item-search').value.trim().toLocaleLowerCase();
    const matches=allItems.filter(item=>
      (state.filter==='all'||item.group===state.filter) &&
      (!query||`${item.name} ${item.en||''} ${item.id} ${item.tag} ${item.rule}`.toLocaleLowerCase().includes(query)));
    for(const item of matches) {
      const isSelected=selected.has(item.id),isPrimary=item.id===state.item;
      const row=document.createElement('div');
      row.className='item-option'+(isSelected?' selected':'')+(isPrimary?' primary':'');
      const label=document.createElement('label');label.className='item-check';
      const checkbox=document.createElement('input');checkbox.type='checkbox';
      checkbox.checked=isSelected;checkbox.setAttribute('aria-label',`比較 ${item.name}`);
      checkbox.addEventListener('change',event=>toggleItem(item.id,event.target.checked));
      const fallback=document.createElement('span');fallback.className='mini-icon';
      fallback.textContent=({damage:'↑',speed:'↗',survival:'♥',type:'✦',baseline:'◦'})[item.group]||'◈';
      label.append(checkbox,fallback);
      if(item.id!=='none') {
        const picture=document.createElement('img');picture.className='item-picture';picture.alt='';
        picture.loading='lazy';picture.src=`../../assets/images/items/${item.id}.png`;
        picture.onload=()=>{fallback.hidden=true;};
        picture.onerror=()=>{picture.remove();fallback.hidden=false;};
        label.append(picture);
      }
      const descriptions=document.createElement('span');descriptions.className='item-description';
      const name=document.createElement('strong');name.textContent=item.name;
      const detail=document.createElement('small');detail.textContent=item.tag;
      descriptions.append(name,detail);label.append(descriptions);
      const focus=document.createElement('button');focus.type='button';focus.className='item-primary';
      focus.textContent=isPrimary?'主要':isSelected?'設為主要':'加入比較';
      focus.disabled=isPrimary;
      focus.setAttribute('aria-label',`${isSelected?'設為主要道具':'加入比較'}：${item.name}`);
      focus.addEventListener('click',()=>selectItem(item.id));
      row.append(label,focus);container.append(row);
    }
    if(!matches.length) {
      const empty=document.createElement('p');empty.className='item-empty';
      empty.textContent='沒有符合搜尋條件的可計算道具，試試其他名稱或分類。';container.append(empty);
    }
    const chips=$('item-selected');chips.textContent='';
    for(const item of selectedComparators()) {
      const chip=document.createElement('button');chip.type='button';
      chip.className='selected-chip'+(item.id===state.item?' primary':'');
      chip.textContent=item.name+(item.id===state.item?' ◆':' ×');
      chip.title=item.id===state.item?'主要分析道具，點擊可維持選取':'取消勾選此道具';
      chip.addEventListener('click',()=>item.id===state.item?selectItem(item.id):toggleItem(item.id,false));
      chips.append(chip);
    }
    $('item-count').textContent=`已勾選 ${state.selectedItems.length} / 4 種 · 支援 ${allItems.length} 種比較選項`;
    const it=E.itemById(state.item);
    $('item-detail').textContent=`主要分析：${it.name}。作用：${it.rule}。限制／風險：${it.risk}。`;
    document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('selected',b.dataset.filter===state.filter));
  }
  function renderMetrics() {
    const a=E.byId(state.attacker),d=E.byId(state.defender),m=E.moveById(state.move);
    const o=E.attackOutcome(a,d,m,state.item,opts()),sim=E.simulateTurns(a,d,m,state.item,opts());
    $('metric-damage').textContent=o.min+' – '+o.max;
    $('metric-damage-note').textContent=`平均 ${o.avg.toFixed(1)} · 克制 ${o.eff}× · 招式命中 ${m.accuracy}%`;
    $('metric-ko').textContent=pct(o.koChance);
    const playerSpd=E.speed(a,state.item,{level:50,speedEv:state.speedEv}),enemySpd=E.speed(d,'none',{level:50});
    const order=playerSpd>enemySpd?'先手':playerSpd===enemySpd?'同速':'後手';
    $('metric-speed').textContent=`${playerSpd} / ${enemySpd}`;
    $('metric-speed-note').textContent=`${order} · 我方／對手（對手速度 EV 0）`;
    $('metric-hp').textContent=`${sim.hp} / ${sim.maxHp}`;
    $('metric-hp-note').textContent=`${state.turns} 回合後 · ${sim.enemyHp===0?'對手已倒下':'對手仍在場'}`;
    $('atk-ev-out').textContent=state.attackEv;
    $('spe-ev-out').textContent=state.speedEv;
    $('enemy-hp-out').textContent=state.targetHpPercent+'%';
    $('own-hp-out').textContent=state.ownHpPercent+'%';
    $('turns-out').textContent=state.turns;
  }
  function renderDamage() {
    const atk=E.byId(state.attacker),def=E.byId(state.defender),move=E.moveById(state.move);
    const rows=selectedComparators().map(item=>({item,outcome:E.attackOutcome(atk,def,move,item.id,opts())}));
    const w=545,left=103,right=57,top=31,step=47,h=Math.max(135,top+rows.length*step+37);
    const s=svgRoot('damage-chart',w,h);
    const maxD=Math.max(...rows.map(r=>r.outcome.max),1);
    const x=d3.scale.linear().domain([0,Math.max(maxD,rows[0].outcome.targetHp)*1.16]).range([left,w-right]);
    const threshold=x(rows[0].outcome.targetHp);
    s.append('line').attr('x1',threshold).attr('x2',threshold).attr('y1',4).attr('y2',h-27).attr('stroke','#da866a').attr('stroke-dasharray','4 3');
    s.append('text').attr('x',Math.min(w-81,threshold+5)).attr('y',13).attr('font-size',10).attr('fill','#b46a45').text(`剩餘HP ${rows[0].outcome.targetHp}`);
    s.append('g').attr('class','axis').attr('transform',`translate(0,${h-25})`).call(d3.svg.axis().scale(x).orient('bottom').ticks(5));
    rows.forEach((row,i)=>{
      const y=top+i*step;
      const group=s.append('g').attr('class','chart-clickable').on('click',()=>selectItem(row.item.id));
      if(state.item===row.item.id) group.append('rect').attr('x',0).attr('y',y-5).attr('width',w).attr('height',31).attr('fill','#e8f7f0').attr('rx',5);
      group.append('text').attr('x',0).attr('y',y+13).attr('font-size',11).attr('font-weight',state.item===row.item.id?'800':'500').attr('fill','#4d6174').text(row.item.name);
      group.append('rect').attr('x',left).attr('y',y).attr('width',Math.max(0,x(row.outcome.avg)-left)).attr('height',16).attr('rx',3).attr('fill','#e1efee');
      group.append('rect').attr('x',x(row.outcome.min)).attr('y',y).attr('width',Math.max(1,x(row.outcome.max)-x(row.outcome.min))).attr('height',16).attr('rx',3).attr('fill',state.item===row.item.id?'#158875':'#58a8a1');
      group.append('text').attr('x',Math.min(w-3,x(row.outcome.max)+5)).attr('y',y+13).attr('font-size',10).attr('fill','#62788a').text(`${row.outcome.min}–${row.outcome.max}`);
    });
  }
  function renderHeatmap() {
    const atk=E.byId(state.attacker),m=E.moveById(state.move),items=selectedComparators();
    const w=545,left=103,top=34,cellW=72,cellH=34,h=top+items.length*cellH+37;
    const s=svgRoot('heatmap-chart',w,h);
    const foes=scenarioRoster();
    foes.forEach((p,j)=>s.append('text').attr('x',left+j*cellW+cellW/2).attr('y',19).attr('text-anchor','middle').attr('font-size',10).attr('fill','#556e84').text(p.name.slice(0,4)));
    const textColor = p => p>=.55?'white':'#37637a';
    items.forEach((item,i)=>{
      const y=top+i*cellH;
      s.append('text').attr('x',0).attr('y',y+20).attr('font-size',11).attr('fill',item.id===state.item?'#107f72':'#61778b').attr('font-weight',item.id===state.item?'800':'500').text(item.name);
      foes.forEach((foe,j)=>{
        const result=E.attackOutcome(atk,foe,m,item.id,{...opts(),targetHpPercent:state.targetHpPercent});
        const p=result.koChance,active=item.id===state.item&&foe.id===state.defender;
        const color=d3.interpolateRgb('#ebf2f5','#138a72')(Math.max(0,Math.min(1,p)));
        const g=s.append('g').attr('class','chart-clickable').on('click',()=>{state.defender=foe.id;state.item=item.id;renderControls(true);renderAll();});
        g.append('rect').attr('x',left+j*cellW).attr('y',y).attr('width',cellW-3).attr('height',cellH-4).attr('rx',4).attr('fill',color).attr('stroke',active?'#132f4f':'none').attr('stroke-width',active?2:0);
        g.append('text').attr('x',left+j*cellW+cellW/2-1).attr('y',y+20).attr('text-anchor','middle').attr('font-size',10).attr('font-weight',active?'800':'500').attr('fill',textColor(p)).text(Math.round(p*100)+'%');
        g.append('title').text(`${item.name} → ${foe.name}: 擊倒率 ${pct(p)}，估計傷害 ${result.min}–${result.max}`);
      });
    });
    s.append('text').attr('x',w-3).attr('y',h-5).attr('text-anchor','end').attr('fill','#91a4b2').attr('font-size',9).text('0% = 不足以擊倒；100% = 所有傷害檔位可擊倒');
  }
  function renderHp() {
    const atk=E.byId(state.attacker),def=E.byId(state.defender),m=E.moveById(state.move);
    const comparators=selectedComparators();
    const series=comparators.map(item=>({item,data:E.simulateTurns(atk,def,m,item.id,opts())}));
    const w=545,h=265,left=44,right=18,top=15,bottom=38;
    const s=svgRoot('hp-chart',w,h);
    const x=d3.scale.linear().domain([0,state.turns]).range([left,w-right]);
    const y=d3.scale.linear().domain([0,series[0].data.maxHp]).range([h-bottom,top]);
    s.append('g').attr('class','axis').attr('transform',`translate(0,${h-bottom})`).call(d3.svg.axis().scale(x).orient('bottom').ticks(state.turns).tickFormat(d3.format('d')));
    s.append('g').attr('class','axis').attr('transform',`translate(${left},0)`).call(d3.svg.axis().scale(y).orient('left').ticks(5));
    for(let i=0;i<=4;i++){const v=i*series[0].data.maxHp/4;s.append('line').attr('class','gridline').attr('x1',left).attr('x2',w-right).attr('y1',y(v)).attr('y2',y(v));}
    const line=d3.svg.line().x(p=>x(p.turn)).y(p=>y(p.hp)).interpolate('linear');
    const colors=['#147c70','#e79562','#8c79bc','#598db7'];
    series.forEach(({item,data},i)=>{
      const color=colors[i],primary=item.id===state.item;
      s.append('path').attr('d',line(data.series)).attr('fill','none').attr('stroke',color).attr('stroke-width',primary?3.6:2.3).attr('stroke-opacity',primary?1:.75).attr('stroke-dasharray',primary?null:(i%2?'5 3':null));
      s.selectAll('.hp-point-'+i).data(data.series).enter().append('circle').attr('cx',p=>x(p.turn)).attr('cy',p=>y(p.hp)).attr('r',primary?4.1:3.1).attr('fill',color).append('title').text(p=>`${item.name}: 第 ${p.turn} 回合，HP ${p.hp}/${data.maxHp}`);
    });
    s.append('text').attr('x',w/2).attr('y',h-4).attr('text-anchor','middle').attr('font-size',11).attr('fill','#74879b').text('回合數');
    const legend=elementFor('hp-chart').append('div').attr('class','legend');
    series.forEach(({item},i)=>{
      const span=document.createElement('span');span.style.cursor='pointer';
      const dot=document.createElement('span');dot.className='legend-dot';dot.style.backgroundColor=colors[i];
      span.append(dot,document.createTextNode(' '+item.name+(item.id===state.item?'（主要）':'')));
      span.addEventListener('click',()=>selectItem(item.id));
      legend.node().appendChild(span);
    });
  }
  function renderPareto(records) {
    const w=545,h=290,left=49,right=20,top=16,bottom=42;
    const s=svgRoot('pareto-chart',w,h);
    const x=d3.scale.linear().domain([0,100]).range([left,w-right]);
    const y=d3.scale.linear().domain([0,100]).range([h-bottom,top]);
    const size=d3.scale.linear().domain([0,100]).range([5.5,15]);
    s.append('g').attr('class','axis').attr('transform',`translate(0,${h-bottom})`).call(d3.svg.axis().scale(x).orient('bottom').ticks(5));
    s.append('g').attr('class','axis').attr('transform',`translate(${left},0)`).call(d3.svg.axis().scale(y).orient('left').ticks(5));
    [20,40,60,80].forEach(v=>{
      s.append('line').attr('class','gridline').attr('x1',x(v)).attr('x2',x(v)).attr('y1',top).attr('y2',h-bottom);
      s.append('line').attr('class','gridline').attr('x1',left).attr('x2',w-right).attr('y1',y(v)).attr('y2',y(v));
    });
    records.forEach((r,i)=>{
      const item=E.itemById(r.itemId),selected=r.itemId===state.item;
      const cx=x(r.speed)+(i%3-1)*3,cy=y(r.output)+(i%4-1.5)*2;
      const g=s.append('g').attr('class','chart-clickable').on('click',()=>selectItem(item.id));
      g.append('circle').attr('cx',cx).attr('cy',cy).attr('r',size(r.survival)+(selected?3:0)).attr('fill',selected?'#164d68':r.nondominated?'#36a886':'#acb9c5').attr('fill-opacity',selected?.94:.65).attr('stroke',selected?'#0c344a':'#ffffff').attr('stroke-width',selected?2:1);
      g.append('title').text(`${item.name}\n先手率 ${r.speed.toFixed(1)}%\n平均輸出 ${r.output.toFixed(1)}%\n首擊後 HP ${r.survival.toFixed(1)}%\n${r.nondominated?'非支配解':'非非支配解'}`);
      if(selected)g.append('text').attr('x',cx).attr('y',cy-size(r.survival)-9).attr('text-anchor','middle').attr('fill','#1b4b64').attr('font-size',11).attr('font-weight','800').text(item.name);
    });
    s.append('text').attr('x',(left+w-right)/2).attr('y',h-4).attr('text-anchor','middle').attr('font-size',11).attr('fill','#657b90').text('跨六個情境的先手比例 (%)');
    s.append('text').attr('x',12).attr('y',h/2).attr('transform',`rotate(-90 12 ${h/2})`).attr('text-anchor','middle').attr('font-size',11).attr('fill','#657b90').text('平均傷害 / 對手最大 HP (%)');
    const group=elementFor('pareto-chart').append('div').attr('class','legend');
    group.html('<span><span class="legend-dot" style="background:#36a886"></span> 非支配解</span><span><span class="legend-dot" style="background:#acb9c5"></span> 被支配</span><span><span class="legend-dot" style="background:#164d68"></span> 目前選擇</span>');
  }
  function renderInsight(records) {
    const a=E.byId(state.attacker),d=E.byId(state.defender),m=E.moveById(state.move),it=E.itemById(state.item);
    const o=E.attackOutcome(a,d,m,state.item,opts()),baseline=E.attackOutcome(a,d,m,'none',opts());
    const here=records.find(r=>r.itemId===state.item);
    const mySpeed=E.speed(a,state.item,{speedEv:state.speedEv}),theirSpeed=E.speed(d,'none');
    const change=o.avg-baseline.avg;
    const comparison=change>0.05?`平均傷害增加 <strong>${change.toFixed(1)}</strong>。`:change<-.05?`平均傷害減少 ${Math.abs(change).toFixed(1)}。`:'對這招的估計傷害沒有直接提升。';
    const speedText=mySpeed>theirSpeed?'可比對手先出手':mySpeed===theirSpeed?'雙方同速，可能發生速度抽籤':'仍比對手慢';
    $('insight').innerHTML=`<p><strong>${escapeHTML(it.name)}</strong> 用在 ${escapeHTML(a.name)} 的「${escapeHTML(m.name)}」，對 ${escapeHTML(d.name)} 預估為 <strong>${o.min}–${o.max}</strong> 傷害（倍率 ${o.eff}×）。</p>`+
      `<p>${comparison} 速度 <strong>${mySpeed} : ${theirSpeed}</strong>，${speedText}。</p>`+
      `<p class="risk">限制或代價：${escapeHTML(it.risk)}</p>`+
      `<p>在<strong>目前勾選的 ${records.length} 種道具</strong>內做 Pareto 分析：<strong>${here.nondominated?'目前屬於非支配解':'目前被其他勾選道具支配'}</strong>。結果會隨勾選清單和六個情境改變。</p>`;
    $('comparison').textContent='';
    for(const r of records) {
      const item=E.itemById(r.itemId),row=document.createElement('div');row.className='compare-row';
      const body=document.createElement('div');
      const title=document.createElement('strong');title.textContent=item.name;
      const label=document.createElement('span');label.className='pareto-status';label.textContent=r.nondominated?'非支配解':'被支配';
      const numbers=document.createElement('small');numbers.textContent=`輸出 ${r.output.toFixed(1)}%　先手 ${r.speed.toFixed(1)}%　首擊後 HP ${r.survival.toFixed(1)}%`;
      body.append(title,label,numbers);
      const btn=document.createElement('button');btn.type='button';btn.textContent=r.itemId===state.item?'目前主要':'設為主要';btn.disabled=r.itemId===state.item;
      btn.addEventListener('click',()=>selectItem(r.itemId));
      row.append(body,btn);$('comparison').append(row);
    }
  }
  function renderAll(){renderItemChoices();renderMetrics();renderDamage();renderHeatmap();renderHp();const scenarios=scenarioRoster();const records=E.pareto(selectedComparators().map(i=>E.benchmark(E.byId(state.attacker),E.moveById(state.move),i.id,{...opts(),scenarios})));renderPareto(records);renderInsight(records);}
  function bind() {
    $('attacker').addEventListener('change',e=>{state.attacker=Number(e.target.value);state.move=E.byId(state.attacker).moves[0];$('attacker-search').value='';renderControls(true);renderAll();});
    $('defender').addEventListener('change',e=>{state.defender=Number(e.target.value);$('defender-search').value='';renderControls(true);renderAll();});
    for(const role of ['attacker','defender']){$(role+'-search').addEventListener('input',()=>renderControls(true));}
    $('move').addEventListener('change',e=>{state.move=e.target.value;renderAll();});
    $('enemy-move').addEventListener('change',e=>{E.byId(state.defender).enemyMove=e.target.value;renderAll();});
    [['atk-ev','attackEv'],['spe-ev','speedEv'],['enemy-hp','targetHpPercent'],['own-hp','ownHpPercent'],['turns','turns']].forEach(([id,key])=>$(id).addEventListener('input',e=>{state[key]=Number(e.target.value);renderAll();}));
    document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{state.filter=b.dataset.filter;renderItemChoices();}));
    $('item-search').addEventListener('input',renderItemChoices);
    $('clear-items').addEventListener('click',()=>{state.selectedItems=[state.item];renderAll();});
    $('reset').addEventListener('click',()=>{$('attacker-search').value='';$('defender-search').value='';$('item-search').value='';Object.assign(state,{attacker:initialAttacker,defender:initialDefender,move:E.byId(initialAttacker).moves[0],item:'life-orb',selectedItems:['choice-band','life-orb','leftovers'],attackEv:252,speedEv:252,ownHpPercent:100,targetHpPercent:100,turns:4,filter:'all'});D.roster.forEach(p=>p.enemyMove=p.moves[0]);Object.entries({'atk-ev':252,'spe-ev':252,'enemy-hp':100,'own-hp':100,'turns':4}).forEach(([id,value])=>$(id).value=value);renderControls(true);renderAll();});
  }
  const label=$('data-status');
  if(window.AC9_DATA){label.textContent=`已載入本機劍盾資料：${D.roster.length.toLocaleString()} 個寶可夢／型態、${Object.keys(D.moves).length.toLocaleString()} 種招式；PokéAPI 道具資料 ${D.meta?.pokeapiItems ?? '—'} 筆，已建模 ${allItems.length} 種比較選項。僅已建模道具可進行計算。`;}
  else{label.classList.add('demo');label.textContent='尚未產生 AC9 資料，目前使用六隻寶可夢的示範資料與人工整理的道具規則。請執行 python pages/ac9/tools/build_ac9_data.py。';}
  renderControls(true);bind();renderAll();
})();
