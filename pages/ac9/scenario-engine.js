/* AC9 scenario adapter for the pinned Smogon calculator. All damage is conditional on a successful selected hit sequence. */
(function(root){
  'use strict';
  const C=root.calc, data=root.AC9_DATA||root.AC9_DEMO, G=C.Generations.get(8);
  const statKeys=['hp','atk','def','spa','spd','spe'], statNames={hp:'HP',atk:'攻擊',def:'防禦',spa:'特攻',spd:'特防',spe:'速度'};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const id=x=>C.toID(x), speciesMap=new Map(), itemMap=new Map([...G.items].map(x=>[x.id,x]));
  const roster=data.roster.filter(p=>{const s=G.species.get(id(p.en));if(!s)return false;speciesMap.set(p.id,s);return p.moves.some(m=>G.moves.get(id(m))?.category!=='Status'&&G.moves.get(id(m)));});
  const byId=n=>roster.find(p=>p.id===Number(n));
  const metaById=new Map(Object.entries(data.itemMeta||{}).map(([k,v])=>[id(k),v])),knownById=new Map((root.AC9_DEMO?.items||[]).map(v=>[id(v.id),v]));
  const items=[{id:'',name:'不攜帶',en:''},...Array.from(itemMap.values(),v=>({id:v.id,name:metaById.get(v.id)?.name||knownById.get(v.id)?.name||v.name,en:v.name}))];
  const itemById=x=>items.find(v=>v.id===x);
  const abilitiesFor=p=>{const s=speciesMap.get(p.id),names=[...new Set([...(p.abilities||[]),...Object.values(s.abilities||{})].map(x=>G.abilities.get(id(x))?.name).filter(Boolean))];return names.length?names:['No Ability'];};
  const movesFor=p=>p.moves.map(k=>({id:k,info:data.moves[k],calc:G.moves.get(id(k))})).filter(x=>x.calc&&x.calc.category!=='Status');
  const natures=[...G.natures].map(n=>n.name);
  function defaultSide(p,moveId,item=''){const moves=movesFor(p);return {id:p.id,level:50,hp:100,ivs:Object.fromEntries(statKeys.map(k=>[k,31])),evs:Object.fromEntries(statKeys.map(k=>[k,0])),boosts:Object.fromEntries(statKeys.slice(1).map(k=>[k,0])),passed:Object.fromEntries(statKeys.slice(1).map(k=>[k,0])),nature:'Serious',ability:abilitiesFor(p)[0],abilityOn:false,item,status:'',move:moves.find(m=>id(m.id)===id(moveId))?.id||moves[0].id,hits:0,crit:false,reflect:false,screen:false,veil:false,tailwind:false,protect:false,charge:false};}
  function defaults(){const a=byId(445)||roster[0],b=byId(887)||roster[1]||roster[0];return {attacker:0,sides:[defaultSide(a,'dragonclaw',''),defaultSide(b,'dragonclaw','choicescarf')],weather:'',terrain:'',gravity:false,magicRoom:false,wonderRoom:false,trickRoom:false,comparison:'choiceband'};}
  function pokemon(s){const species=speciesMap.get(s.id);if(!species)throw Error('不支援此寶可夢型態');const boosts=Object.fromEntries(statKeys.slice(1).map(k=>[k,clamp(Number(s.boosts[k])+Number(s.passed[k]),-6,6)]));const options={level:s.level,nature:s.nature,ivs:s.ivs,evs:s.evs,boosts,ability:s.ability,abilityOn:s.abilityOn,item:itemMap.get(s.item)?.name,status:s.status};const first=new C.Pokemon(G,species.name,options);return new C.Pokemon(G,species.name,{...options,curHP:Math.max(1,Math.round(first.maxHP()*s.hp/100))});}
  function sideField(s){return {isReflect:s.reflect,isLightScreen:s.screen,isAuroraVeil:s.veil,isTailwind:s.tailwind,isProtected:s.protect,isCharge:s.charge};}
  function field(state){return new C.Field({gameType:'Singles',weather:state.weather||undefined,terrain:state.terrain||undefined,isGravity:state.gravity,isMagicRoom:state.magicRoom,isWonderRoom:state.wonderRoom,attackerSide:sideField(state.sides[state.attacker]),defenderSide:sideField(state.sides[1-state.attacker])});}
  function pmf(damage){
    const single=arr=>{const out=new Map();for(const d of arr)out.set(d,(out.get(d)||0)+1/arr.length);return out;};
    if(typeof damage==='number')return [{damage,prob:1}];
    if(!damage.length)return [{damage:0,prob:1}];
    if(typeof damage[0]==='number'&&damage.length<16)return [{damage:damage.reduce((s,n)=>s+n,0),prob:1}];
    let dist=new Map([[0,1]]);const hits=typeof damage[0]==='number'?[damage]:damage;
    for(const hit of hits){const next=new Map(),h=single(hit);for(const [a,p] of dist)for(const [b,q] of h)next.set(a+b,(next.get(a+b)||0)+p*q);dist=next;}
    return [...dist].sort((a,b)=>a[0]-b[0]).map(([damage,prob])=>({damage,prob}));
  }
  const chance=(dist,hp)=>clamp(dist.reduce((s,r)=>s+(r.damage>=hp?r.prob:0),0),0,1);
  function analyze(state){const a=state.sides[state.attacker],b=state.sides[1-state.attacker],attacker=pokemon(a),defender=pokemon(b),moveData=G.moves.get(id(a.move));if(!moveData)throw Error('請選擇可計算的攻擊招式');
    const move=new C.Move(G,moveData.name,{ability:attacker.ability,item:attacker.item,species:attacker.name,hits:a.hits||undefined,isCrit:a.crit});const result=C.calculate(G,attacker,defender,move,field(state));const dist=pmf(result.damage),range=result.range();
    return {dist,min:range[0],max:range[1],mean:dist.reduce((s,r)=>s+r.damage*r.prob,0),hp:defender.curHP(),maxHp:defender.maxHP(),attackerHp:attacker.curHP(),attackerMaxHp:attacker.maxHP(),threshold:chance(dist,defender.curHP()),move:result.move,attackerSpeed:result.attacker.stats.spe,defenderSpeed:result.defender.stats.spe,desc:result.rawDesc,baseAccuracy:data.moves[a.move]?.accuracy??null};
  }
  function variations(state,itemIds){return [...new Set(itemIds)].filter(x=>itemById(x)).map(item=>{const next=structuredClone(state);next.sides[next.attacker].item=item;return {item,...analyze(next)};});}
  function stages(state){const a=state.sides[state.attacker],b=state.sides[1-state.attacker],category=G.moves.get(id(a.move)).category,atk=category==='Physical'?'atk':'spa',def=category==='Physical'?'def':'spd';const values=v=>[...new Set([-6,-4,-2,0,2,4,6,v])].sort((x,y)=>x-y);const xs=values(a.boosts[atk]),ys=values(b.boosts[def]),cells=[];for(const y of ys)for(const x of xs){const s=structuredClone(state);s.sides[s.attacker].boosts[atk]=x;s.sides[1-s.attacker].boosts[def]=y;const r=analyze(s);cells.push({x,y,threshold:r.threshold,mean:r.mean});}return {xs,ys,cells,atk,def};}
  root.AC9Scenario={G,C,roster,byId,items,itemById,abilitiesFor,movesFor,natures,defaultSide,defaults,statKeys,statNames,pokemon,analyze,chance,variations,stages,pmf};
})(typeof window!=='undefined'?window:globalThis);
