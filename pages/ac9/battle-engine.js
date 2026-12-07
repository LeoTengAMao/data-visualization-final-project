/* Offline 6v6 teaching simulator; no claim of Showdown rules parity. */
(function(root) {
  'use strict';
  const E = root.AC9Engine || require('./engine.js');
  const active = (b,s) => b.teams[s][b.active[s]];
  const alive = team => team.some(p => p.hp > 0);
  const choice = p => p.item.startsWith('choice-');
  const random = b => { b.seed = (Math.imul(b.seed,1664525)+1013904223) >>> 0; return b.seed / 4294967296; };
  const event = (b,type,side,text) => b.events.push({turn:b.turn,type,side,text});
  const name = p => p.species.name;
  function makeMember(config) {
    const species = E.byId(config.id);
    if (!species || !E.itemById(config.item)) throw Error('無效寶可夢或道具');
    const moves = config.moves.filter(Boolean);
    if (!moves.length || moves.length > 4 || new Set(moves).size!==moves.length || moves.some(m => !species.moves.includes(m) || !E.moveById(m)?.power)) throw Error('每位成員須有 1–4 個不重複的可用攻擊招式');
    const maxHp = E.stat(species,0,50,0);
    return {species,moves,item:config.item,maxHp,hp:maxHp,locked:null,consumed:false};
  }
  function snapshot(b) { b.history.push({turn:b.turn,hp:b.teams.map(t=>100*t.reduce((n,p)=>n+p.hp,0)/t.reduce((n,p)=>n+p.maxHp,0))}); }
  function create(teams,seed=42) {
    if (teams.length!==2 || teams.some(t=>t.length!==6)) throw Error('雙方必須各有六位成員');
    const b={teams:teams.map(t=>t.map(makeMember)),active:[0,0],turn:0,seed:seed>>>0,events:[],history:[],result:null};
    event(b,'start',null,'雙方首位登場'); snapshot(b); return b;
  }
  function actions(b,s) {
    if(b.result) return [];
    const p=active(b,s), swaps=b.teams[s].flatMap((x,i)=>i!==b.active[s]&&x.hp>0?[{kind:'switch',index:i}]:[]);
    if(p.hp<=0) return swaps;
    if(active(b,1-s).hp<=0) return [{kind:'wait'}];
    return [...p.moves.filter(m=>!p.locked||p.locked===m).map(move=>({kind:'move',move})),...swaps];
  }
  function damage(b,s,m) { const p=active(b,s), q=active(b,1-s); return E.damageRolls(p.species,q.species,E.moveById(m),p.item,{level:50,defenderItemId:q.item}); }
  function ai(b,s) {
    const a=actions(b,s), moves=a.filter(x=>x.kind==='move');
    const score=x=>damage(b,s,x.move).reduce((t,n)=>t+n,0)*(E.moveById(x.move).accuracy??100);
    return moves.sort((x,y)=>score(y)-score(x))[0]||a[0];
  }
  function changeHp(b,s,delta,reason) {
    const p=active(b,s), old=p.hp; p.hp=Math.max(0,Math.min(p.maxHp,p.hp+delta));
    if(p.hp!==old) event(b,'hp',s,`${name(p)} ${reason} ${p.hp-old>0?'+':''}${p.hp-old} HP (${p.hp}/${p.maxHp})`);
    if(old>0&&p.hp===0) event(b,'faint',s,`${name(p)} 倒下`);
    return Math.abs(p.hp-old);
  }
  function berry(b,s) {const p=active(b,s);if(p.hp>0&&p.item==='sitrus-berry'&&!p.consumed&&p.hp<=p.maxHp/2){p.consumed=true;changeHp(b,s,Math.max(1,Math.floor(p.maxHp/4)),'文柚果');}}
  function switchTo(b,s,i) {active(b,s).locked=null;b.active[s]=i;event(b,'switch',s,`${name(active(b,s))} 登場`);}
  function move(b,s,id) {
    const p=active(b,s),q=active(b,1-s),m=E.moveById(id);if(!p.hp||!q.hp)return;
    if(choice(p))p.locked=id;
    event(b,'move',s,`${name(p)} 使用 ${m.name}`);
    if(random(b)*100 >= (m.accuracy??100)){event(b,'miss',s,'未命中');return;}
    const rolls=damage(b,s,id);let d=rolls[Math.floor(random(b)*16)];
    if(!d){event(b,'immune',1-s,'屬性免疫');return;}
    if(q.item==='focus-sash'&&!q.consumed&&q.hp===q.maxHp&&d>=q.hp){q.consumed=true;d=q.hp-1;event(b,'item',1-s,'氣勢披帶觸發');}
    const dealt=changeHp(b,1-s,-d,'受到傷害');berry(b,1-s);
    if(dealt&&q.item==='rocky-helmet'&&m.contact)changeHp(b,s,-Math.max(1,Math.floor(p.maxHp/6)),'凸凸頭盔反傷');
    if(dealt&&p.hp&&p.item==='life-orb')changeHp(b,s,-Math.max(1,Math.floor(p.maxHp/10)),'生命寶珠反傷');
    if(dealt&&p.hp&&p.item==='shell-bell')changeHp(b,s,Math.max(1,Math.floor(dealt/8)),'貝殼之鈴');berry(b,s);
  }
  function settle(b) {const a=b.teams.map(alive);if(!a[0]||!a[1])b.result=a[0]?'A':a[1]?'B':'draw';else if(b.turn>=100)b.result='limit';if(b.result)event(b,'end',null,`結束：${b.result}`);}
  function step(b,commands) {
    if(b.result)throw Error('對戰已結束');
    for(let s=0;s<2;s++)if(!actions(b,s).some(a=>a.kind===commands[s]?.kind&&a.move===commands[s].move&&a.index===commands[s].index))throw Error('無效行動');
    const replacement=b.active.some((_,s)=>active(b,s).hp===0);
    if(!replacement){b.turn++;event(b,'turn',null,`第 ${b.turn} 回合`);}
    for(let s=0;s<2;s++)if(commands[s].kind==='switch')switchTo(b,s,commands[s].index);
    if(replacement)return b;
    const speeds=[0,1].map(s=>E.speed(active(b,s).species,active(b,s).item,{level:50}));
    const order=speeds[0]===speeds[1]?(random(b)<.5?[0,1]:[1,0]):speeds[0]>speeds[1]?[0,1]:[1,0];
    for(const s of order)if(commands[s].kind==='move')move(b,s,commands[s].move);
    for(let s=0;s<2;s++) {const p=active(b,s);if(!p.hp)continue;
      if(p.item==='leftovers'||(p.item==='black-sludge'&&p.species.types.includes('Poison')))changeHp(b,s,Math.max(1,Math.floor(p.maxHp/16)),'回合末回復');
      else if(p.item==='black-sludge')changeHp(b,s,-Math.max(1,Math.floor(p.maxHp/8)),'黑色污泥扣血');berry(b,s);
    }
    settle(b);snapshot(b);return b;
  }
  function compare(teams,items,seed,count=20){return items.map(item=>{const results={item,A:0,B:0,draw:0,limit:0};for(let i=0;i<count;i++){const copy=teams.map(t=>t.map(p=>({...p})));copy[0][0].item=item;const b=create(copy,(seed+i)>>>0);while(!b.result)step(b,[ai(b,0),ai(b,1)]);results[b.result]++;}return results;});}
  // Compare hypothetical next turns against the exact current matchup. Never consume the live RNG or mutate the live battle.
  function preview(b,moveId,items,count=32) {
    if(!actions(b,0).some(a=>a.kind==='move'&&a.move===moveId))return [];
    const p=active(b,0),q=active(b,1);
    return [...new Set(items)].filter(id=>E.itemById(id)).map(item=>{
      let own=0,enemy=0,ko=0;
      for(let i=0;i<count;i++){
        const copy={...b,teams:b.teams.map(t=>t.map(x=>({...x}))),active:[...b.active],events:[],history:[],seed:(b.seed+Math.imul(i,0x9e3779b9))>>>0};
        const holder=active(copy,0);
        if(item!==holder.item){holder.item=item;holder.consumed=false;holder.locked=null;}
        step(copy,[{kind:'move',move:moveId},ai(copy,1)]);
        const a=active(copy,0),d=active(copy,1);own+=a.hp;enemy+=q.hp-d.hp;if(!d.hp)ko++;
      }
      const rolls=E.damageRolls(p.species,q.species,E.moveById(moveId),item,{level:50,defenderItemId:q.item});
      const ownSpeed=E.speed(p.species,item,{level:50}),enemySpeed=E.speed(q.species,q.item,{level:50});
      return {item,netDamage:100*enemy/count/q.maxHp,ownHp:100*own/count/p.maxHp,koRate:100*ko/count,damageMin:Math.min(...rolls),damageMax:Math.max(...rolls),ownSpeed,enemySpeed};
    });
  }
  const api={create,actions,ai,step,compare,active,preview};root.AC9Battle=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
