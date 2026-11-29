/* AC9 teaching-model engine. Pure and testable. Deliberately NOT an exact Gen8 damage simulator. */
(function(root, factory) {
  const demo = root.AC9_DEMO || (typeof module !== 'undefined' ? require('../../../data/demo/ac9-demo.js') : null);
  const data = root.AC9_DATA ? {
    ...root.AC9_DATA,
    items: (demo ? demo.items : root.AC9_DATA.items || []).map(item => ({
      ...item,
      name: root.AC9_DATA.itemMeta?.[item.id]?.name || item.name,
      en: root.AC9_DATA.itemMeta?.[item.id]?.en || item.en,
      officialDescription: root.AC9_DATA.itemMeta?.[item.id]?.description || ''
    }))
  } : demo;
  const api = factory(data);
  root.AC9Engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis, function(DATA) {
  'use strict';
  if (!DATA) return {};
  const pokemonById = new Map(DATA.roster.map(p => [p.id,p]));
  const itemsById = new Map(DATA.items.map(i => [i.id,i]));
  const byId = id => pokemonById.get(Number(id));
  const itemById = id => itemsById.get(id);
  const moveById = id => DATA.moves[id];
  const clamp = (n,low,high) => Math.min(high,Math.max(low,n));
  function stat(species, index, level=50, ev=0, iv=31) {
    const base = species.stats[index];
    let result = Math.floor((2*base+iv+Math.floor(clamp(ev,0,252)/4))*level/100);
    return index === 0 ? result+level+10 : result+5; // neutral nature
  }
  function effectiveness(attackType, defender) {
    return defender.types.reduce((acc, t) => acc * ((DATA.typeTable[attackType] || {})[t] ?? 1), 1);
  }
  function speed(pokemon, itemId, opts={}) {
    const ev = opts.speedEv ?? 0;
    const initial = stat(pokemon,5,opts.level || 50,ev);
    return itemId === 'choice-scarf' ? Math.floor(initial*1.5) : initial;
  }
  function damageRolls(atkP, defP, move, atkItemId='none', opts={}) {
    if (!atkP || !defP || !move || !move.power) return Array(16).fill(0);
    const level = opts.level || 50;
    const ai = move.category === 'physical' ? 1 : 3;
    const di = move.category === 'physical' ? 2 : 4;
    let atk = stat(atkP,ai,level,opts.attackEv??0);
    let def = stat(defP,di,level,opts.defenseEv??0);
    if (ai===1 && atkItemId==='choice-band') atk = Math.floor(atk*1.5);
    if (ai===3 && atkItemId==='choice-specs') atk = Math.floor(atk*1.5);
    if (di===4 && opts.defenderItemId==='assault-vest') def = Math.floor(def*1.5);
    if (opts.defenderItemId==='eviolite' && defP.canEvolve) def = Math.floor(def*1.5);
    const eff = effectiveness(move.type,defP);
    if(eff===0) return Array(16).fill(0);
    const stab = atkP.types.includes(move.type) ? 1.5 : 1;
    let mult = stab*eff;
    if (atkItemId==='life-orb') mult *= 1.3;
    if (atkItemId==='expert-belt' && eff>1) mult *= 1.2;
    if (atkItemId==='muscle-band' && move.category==='physical') mult *= 1.1;
    if (atkItemId==='wise-glasses' && move.category==='special') mult *= 1.1;
    if (itemById(atkItemId)?.boostType === move.type) mult *= 1.2;
    const base = Math.floor(Math.floor(((2*level/5+2)*move.power*atk/Math.max(1,def))/50)+2);
    return Array.from({length:16},(_,i) => Math.max(1,Math.floor(base*(85+i)/100*mult)));
  }
  function attackOutcome(atkP, defP, move, itemId='none', opts={}) {
    const rolls=damageRolls(atkP,defP,move,itemId,opts);
    const avg=rolls.reduce((a,b)=>a+b,0)/16;
    const targetMaxHp=stat(defP,0,opts.level || 50,opts.targetHpEv??0);
    const targetHp=Math.max(1,Math.floor(targetMaxHp*(opts.targetHpPercent??100)/100));
    const chance=rolls.filter(x=>x>=targetHp).length/16*(move.accuracy??100)/100;
    return {rolls,min:Math.min(...rolls),max:Math.max(...rolls),avg,targetMaxHp,targetHp,koChance:chance,eff:effectiveness(move.type,defP),stab:atkP.types.includes(move.type)};
  }
  function healEndHp(hp,maxHp,itemId,usedBerry,holderTypes=[]) {
    if (hp<=0) return {hp:0,usedBerry};
    if(itemId==='sitrus-berry'&&!usedBerry&&hp<=Math.floor(maxHp/2)) {
      hp=Math.min(maxHp,hp+Math.floor(maxHp/4)); usedBerry=true;
    }
    if(itemId==='leftovers') hp=Math.min(maxHp,hp+Math.max(1,Math.floor(maxHp/16)));
    if(itemId==='black-sludge') hp=holderTypes.includes('Poison') ?
      Math.min(maxHp,hp+Math.max(1,Math.floor(maxHp/16))) :
      Math.max(0,hp-Math.max(1,Math.floor(maxHp/8)));
    return {hp,usedBerry};
  }
  function takeEnemyHit(current,maxHp,dmg,itemId,usedSash) {
    if (current<=0||dmg<=0) return {hp:current,usedSash};
    if(itemId==='focus-sash'&&!usedSash&&current===maxHp&&dmg>=current) return {hp:1,usedSash:true};
    return {hp:Math.max(0,current-dmg),usedSash};
  }
  function oneHitSurvival(atkP,defP,atkItemId,opts={}) {
    const level=opts.level||50, maxHp=stat(atkP,0,level);
    let hp=Math.floor(maxHp*(opts.ownHpPercent??100)/100);
    let usedBerry=false;
    if(atkItemId==='sitrus-berry'&&hp>0&&hp<=Math.floor(maxHp/2)){
      hp=Math.min(maxHp,hp+Math.max(1,Math.floor(maxHp/4)));usedBerry=true;
    }
    const defMove=moveById(defP.enemyMove);
    const taken=Math.round(attackOutcome(defP,atkP,defMove,'none',{level,defenderItemId:atkItemId}).avg);
    hp=takeEnemyHit(hp,maxHp,taken,atkItemId,false).hp;
    // One-turn risk proxy includes Life Orb cost if the selected attack deals damage.
    if(atkItemId==='life-orb'&&opts.ownMove&&hp>0&&
        attackOutcome(atkP,defP,opts.ownMove,atkItemId,{level,attackEv:opts.attackEv??0}).avg>0) {
      hp=Math.max(0,hp-Math.max(1,Math.floor(maxHp/10)));
    }
    if(atkItemId==='shell-bell'&&opts.ownMove&&hp>0) {
      const dealt=attackOutcome(atkP,defP,opts.ownMove,atkItemId,{level,attackEv:opts.attackEv??0}).avg;
      if(dealt>0) hp=Math.min(maxHp,hp+Math.max(1,Math.floor(dealt/8)));
    }
    hp=healEndHp(hp,maxHp,atkItemId,usedBerry,atkP.types).hp;
    return {hp,maxHp,damage:taken};
  }
  function simulateTurns(atkP,defP,move,itemId,opts={}) {
    const level=opts.level||50,turns=opts.turns??4;
    const maxHp=stat(atkP,0,level),enemyMaxHp=stat(defP,0,level);
    let hp=Math.max(1,Math.floor(maxHp*(opts.ownHpPercent??100)/100));
    let enemyHp=Math.max(1,Math.floor(enemyMaxHp*(opts.targetHpPercent??100)/100));
    const atkDamage=Math.round(attackOutcome(atkP,defP,move,itemId,{level,attackEv:opts.attackEv??0}).avg);
    const enemyMove=moveById(defP.enemyMove);
    const enemyDamage=Math.round(attackOutcome(defP,atkP,enemyMove,'none',{level,defenderItemId:itemId}).avg);
    const ownSpd=speed(atkP,itemId,{level,speedEv:opts.speedEv??0});
    const foeSpd=speed(defP,'none',{level});
    const first=ownSpd>=foeSpd; // exact speed ties resolved as player-first for display only
    const series=[{turn:0,hp,enemyHp}];
    let usedBerry=false,usedSash=false;
    if(itemId==='sitrus-berry'&&hp<=Math.floor(maxHp/2)){
      hp=Math.min(maxHp,hp+Math.max(1,Math.floor(maxHp/4)));usedBerry=true;
      series[0].hp=hp;
    }
    const attack=()=>{
      if(hp<=0||enemyHp<=0)return;
      const before=enemyHp;
      enemyHp=Math.max(0,enemyHp-atkDamage);
      if(itemId==='shell-bell' && before>enemyHp && hp>0) hp=Math.min(maxHp,hp+Math.max(1,Math.floor((before-enemyHp)/8)));
      if(itemId==='life-orb'&&before>enemyHp) hp=Math.max(0,hp-Math.max(1,Math.floor(maxHp/10)));
    };
    const retaliate=()=>{
      if(enemyHp<=0||hp<=0)return;
      const result=takeEnemyHit(hp,maxHp,enemyDamage,itemId,usedSash);
      hp=result.hp; usedSash=result.usedSash;
      if(itemId==='rocky-helmet'&&enemyDamage>0&&enemyMove.contact) {
        enemyHp=Math.max(0,enemyHp-Math.max(1,Math.floor(enemyMaxHp/6)));
      }
      if(itemId==='sitrus-berry'&&!usedBerry&&hp>0&&hp<=Math.floor(maxHp/2)){
        hp=Math.min(maxHp,hp+Math.max(1,Math.floor(maxHp/4))); usedBerry=true;
      }
    };
    for(let turn=1;turn<=turns;turn++) {
      if(hp>0&&enemyHp>0) {
        if(first){attack();retaliate();} else {retaliate();attack();}
      }
      const finish=healEndHp(hp,maxHp,itemId,usedBerry,atkP.types);
      hp=finish.hp; usedBerry=finish.usedBerry;
      series.push({turn,hp,enemyHp});
    }
    return {series,hp,maxHp,enemyHp,enemyMaxHp,first,atkDamage,enemyDamage};
  }
  function benchmark(atkP,move,itemId,opts={}) {
    const summaries=(opts.scenarios || DATA.roster.slice(0,6)).map(foe=>{
      const result=attackOutcome(atkP,foe,move,itemId,{level:opts.level||50,attackEv:opts.attackEv??0,targetHpPercent:opts.targetHpPercent??100});
      const mySpeed=speed(atkP,itemId,{level:opts.level||50,speedEv:opts.speedEv??0});
      const theirSpeed=speed(foe,'none',{level:opts.level||50});
      return {
        foe, outcome:result,
        speedWin: mySpeed>theirSpeed?1:mySpeed===theirSpeed?.5:0,
        survival: oneHitSurvival(atkP,foe,itemId,{level:opts.level||50,ownHpPercent:opts.ownHpPercent??100,ownMove:move,attackEv:opts.attackEv??0}),
      };
    });
    const mean = a => a.reduce((s,n)=>s+n,0)/Math.max(a.length,1);
    return {
      itemId, scenarios:summaries,
      output:mean(summaries.map(x=>Math.min(1,x.outcome.avg/x.outcome.targetMaxHp)))*100,
      speed:mean(summaries.map(x=>x.speedWin))*100,
      survival:mean(summaries.map(x=>x.survival.hp/x.survival.maxHp))*100,
    };
  }
  function pareto(items){
    return items.map(a=>({ ...a, nondominated:!items.some(b=>b!==a&&
      b.output>=a.output-1e-8&&b.speed>=a.speed-1e-8&&b.survival>=a.survival-1e-8&&
      (b.output>a.output+1e-8||b.speed>a.speed+1e-8||b.survival>a.survival+1e-8))}));
  }
  return {DATA,byId,itemById,moveById,stat,effectiveness,speed,damageRolls,attackOutcome,simulateTurns,oneHitSurvival,benchmark,pareto};
});
