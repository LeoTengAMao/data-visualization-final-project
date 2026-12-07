/* UI for the isolated AC9 6v6 model. */
(() => {
  'use strict';
  const E=window.AC9Engine,B=window.AC9Battle,$=id=>document.getElementById(id);
  const roster=E.DATA.roster.filter(p=>p.moves.some(m=>E.moveById(m)?.power));
  const editors=[];let battle=null;
  const el=(tag,text,parent)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(parent)parent.appendChild(n);return n;};
  function option(select,value,label){const n=el('option',label,select);n.value=value;return n;}
  function select(parent,label){const l=el('label',label,parent);return el('select',null,l);}
  for(let side=0;side<2;side++){
    const pane=el('article',null,$('team-editors'));pane.className='control-card';el('h3',side===0?'我方隊伍 · A':'對方隊伍 · B',pane);const rows=[];editors.push(rows);
    for(let i=0;i<6;i++){
      const row=el('div',null,pane);row.className='battle-member';
      const species=select(row,`${i+1}. 寶可夢`),item=select(row,'攜帶物'),moveSelects=[];
      const preferred=[445,887,823,748,530,635];
      roster.forEach(p=>option(species,p.id,`${p.name} / ${p.en}`));
      species.value=roster.find(p=>p.id===preferred[(i+side)%6])?.id??roster[(i+side)%roster.length].id;
      E.DATA.items.forEach(x=>option(item,x.id,x.name));item.value=['life-orb','choice-scarf','leftovers','focus-sash','choice-band','sitrus-berry'][(i+side)%6];
      const moves=el('div',null,row);moves.className='battle-moves';for(let j=0;j<4;j++)moveSelects.push(select(moves,`招式 ${j+1}`));
      function fill(){const p=E.byId(Number(species.value)),ids=p.moves.filter(m=>E.moveById(m)?.power);moveSelects.forEach((s,j)=>{s.replaceChildren();option(s,'','—');ids.forEach(m=>option(s,m,E.moveById(m).name));s.value=ids[j]||'';});}
      species.addEventListener('change',fill);fill();rows.push({species,item,moveSelects});
    }
  }
  function teams(){return editors.map(t=>t.map(r=>({id:Number(r.species.value),item:r.item.value,moves:r.moveSelects.map(s=>s.value)})));}
  const seed=()=>Number($('battle-seed').value)>>>0;
  const describe=(a,s)=>a.kind==='move'?E.moveById(a.move).name:a.kind==='switch'?`換上 ${battle.teams[s][a.index].species.name}`:'等待對方替換';
  function render(){
    $('battle-field').replaceChildren();
    const result={A:'我方勝利',B:'對方勝利',draw:'平手',limit:'達 100 回合上限'};
    $('battle-status').textContent=battle.result?result[battle.result]:`已完成 ${battle.turn} 回合${battle.active.some((_,s)=>!B.active(battle,s).hp)?' · 請替換倒下成員':''}`;
    battle.teams.forEach((t,s)=>{const card=el('article',null,$('battle-field'));card.className='control-card';el('h3',s===0?'我方現況':'對方現況',card);
      t.forEach((p,i)=>{const row=el('div',null,card);row.className='battle-hp-row';el('span',`${i===battle.active[s]?'▶ ':''}${p.species.name} · ${E.itemById(p.item).name}${p.consumed?' (已消耗)':''}${p.locked?' · 鎖招':''}`,row);const bar=el('progress',null,row);bar.max=p.maxHp;bar.value=p.hp;el('span',`${p.hp}/${p.maxHp}`,row);});
      const sel=$(s?'battle-action-b':'battle-action-a');sel.replaceChildren();if(s===1&&!battle.result)option(sel,'auto','自動：最大預期傷害');B.actions(battle,s).forEach(a=>option(sel,JSON.stringify(a),describe(a,s)));sel.disabled=!!battle.result;
    });
    $('battle-next').disabled=!!battle.result;
    const log=$('battle-log');log.replaceChildren();battle.events.forEach(e=>el('li',`${e.turn?`R${e.turn} `:''}${e.side===0?'A · ':e.side===1?'B · ':''}${e.text}`,log));log.scrollTop=log.scrollHeight;
    if(!window.d3)return;const d=d3,root=d.select('#battle-hp');root.selectAll('*').remove();const svg=root.append('svg').attr('viewBox','0 0 420 220').attr('role','img').attr('aria-label','全隊剩餘 HP 百分比折線圖');
    const x=d.scale.linear().domain([0,Math.max(1,battle.turn)]).range([45,400]),y=d.scale.linear().domain([0,100]).range([180,20]);
    svg.append('g').attr('transform','translate(0,180)').call(d.svg.axis().scale(x).orient('bottom').ticks(Math.min(8,Math.max(1,battle.turn))).tickFormat(d.format('d')));
    svg.append('g').attr('transform','translate(45,0)').call(d.svg.axis().scale(y).orient('left').ticks(5));
    [0,1].forEach(s=>{const color=s?'#f4a261':'#51d6a2';svg.append('path').datum(battle.history).attr('d',d.svg.line().x(v=>x(v.turn)).y(v=>y(v.hp[s]))).attr('fill','none').attr('stroke',color).attr('stroke-width',3);svg.selectAll(`.point-${s}`).data(battle.history).enter().append('circle').attr('class',`point-${s}`).attr('cx',v=>x(v.turn)).attr('cy',v=>y(v.hp[s])).attr('r',3).attr('fill',color);svg.append('text').attr('x',s?210:60).attr('y',207).attr('fill',color).text(s?'B 對方':'A 我方');});
  }
  $('battle-start').addEventListener('click',()=>{try{battle=B.create(teams(),seed());$('battle-items').replaceChildren();render();}catch(e){$('battle-status').textContent=e.message;}});
  $('battle-next').addEventListener('click',()=>{try{const a=$('battle-action-a').value,b=$('battle-action-b').value;B.step(battle,[JSON.parse(a),b==='auto'?B.ai(battle,1):JSON.parse(b)]);render();}catch(e){$('battle-status').textContent=e.message;}});
  $('battle-compare').addEventListener('click',()=>{try{const t=teams(),items=[...new Set([t[0][0].item,'none','life-orb','choice-scarf','leftovers','focus-sash'])];const results=B.compare(t,items,seed());const box=$('battle-items');box.replaceChildren();const svg=d3.select(box).append('svg').attr('viewBox',`0 0 420 ${results.length*38+35}`).attr('role','img').attr('aria-label','道具模擬勝負分布');
    const keys=['A','B','draw','limit'],colors=['#51d6a2','#f4a261','#a4b0be','#b99bf7'];results.forEach((r,i)=>{const g=svg.append('g').attr('transform',`translate(0,${i*38+12})`);g.append('text').attr('x',4).attr('y',13).text(E.itemById(r.item).name);let x=118;keys.forEach((k,j)=>{const w=r[k]*10;g.append('rect').attr('x',x).attr('width',w).attr('height',15).attr('fill',colors[j]);x+=w;});g.append('text').attr('x',325).attr('y',13).text(`${r.A}/20 勝`);});el('p','綠：我方勝　橘：對方勝　灰：平手　紫：回合上限',box);
    }catch(e){$('battle-status').textContent=e.message;}});
})();
