/* AC9 scenario adapter for the pinned Smogon calculator. All damage is conditional on a successful selected hit sequence. */
(function(root){
  'use strict';
  const C=root.calc, data=root.AC9_DATA||root.AC9_DEMO, G=C.Generations.get(8);
  const statKeys=['hp','atk','def','spa','spd','spe'], statNames={hp:'HP',atk:'物攻',def:'物防',spa:'特攻',spd:'特防',spe:'速度'};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const id=x=>C.toID(x), speciesMap=new Map(), itemMap=new Map([...G.items].map(x=>[x.id,x]));
  const roster=data.roster.filter(p=>{const s=G.species.get(id(p.en));if(!s)return false;speciesMap.set(p.id,s);return p.moves.some(m=>G.moves.get(id(m))?.category!=='Status'&&G.moves.get(id(m)));});
  const byId=n=>roster.find(p=>p.id===Number(n));
  const metaById=new Map(Object.entries(data.itemMeta||{}).map(([k,v])=>[id(k),v])),knownById=new Map((root.AC9_DEMO?.items||[]).map(v=>[id(v.id),v]));
  const effects=root.AC9_EFFECTS||{abilities:{},items:{}};
  const effectKey=k=>k==='leek'?'stick':k==='prettyfeather'?'prettywing':effects.items[k+'held']?k+'held':k;
  const items=[{id:'',name:'不攜帶',en:''},...Array.from(itemMap.values(),v=>({id:v.id,name:metaById.get(effectKey(v.id))?.name||knownById.get(v.id)?.name||v.name,en:v.name}))];
  const itemById=x=>items.find(v=>v.id===x);
  const abilitySummary={roughskin:'受到接觸招式時，使攻擊方損失最大 HP 的 1/8。',clearbody:'防止其他寶可夢的招式或特性降低自身能力階級。',intimidate:'出場時使對手的物攻降低 1 階。',levitate:'免疫地面屬性招式；重力等效果可解除此免疫。',hugepower:'物攻能力值加倍。',purepower:'物攻能力值加倍。',adaptability:'屬性一致加成由 1.5 倍提升為 2 倍。',multiscale:'滿 HP 時受到的招式傷害減半。',technician:'威力不超過 60 的招式威力提升 50%。',blaze:'HP 不高於 1/3 時，火屬性招式威力提升 50%。',torrent:'HP 不高於 1/3 時，水屬性招式威力提升 50%。',overgrow:'HP 不高於 1/3 時，草屬性招式威力提升 50%。',guts:'自身有異常狀態時物攻提升 50%，並不受灼傷的物理傷害削弱。',sturdy:'滿 HP 時通常可承受一次會倒下的攻擊並留下 1 HP。原始傷害圖不模擬保命判定。',infiltrator:'招式可無視對手的反射壁、光牆、極光幕及替身等部分防護。',regenerator:'換下時回復最大 HP 的 1/3；本頁不模擬換人。'};
  function abilityInfo(name){const key=id(name),meta=effects.abilities[key];return {name:meta?.name||name,description:abilitySummary[key]||meta?.text||'目前資料未收錄此特性的效果說明。',detail:meta?.detail||'',source:abilitySummary[key]?'戰鬥效果摘要':meta?.text?(meta.gen8?'劍盾遊戲說明':'一般資料說明'):'未收錄',language:abilitySummary[key]?'zh':meta?.language||''};}
  function itemEffect(k){if(!k)return {description:'未攜帶道具，不會獲得攜帶物的額外效果。',detail:'',source:'基準',language:'zh'};const key=effectKey(k),meta=effects.items[key],known=knownById.get(k),fallback=metaById.get(key)?.description;return {description:known?.rule?`${known.rule}。${known.risk||''}`:meta?.text||fallback||'目前資料未收錄此道具的效果；不保證可於《劍／盾》合法使用。',detail:fallback||'',source:known?.rule?'戰鬥效果摘要':meta?.text?(meta.gen8?'劍盾遊戲說明':'一般資料說明'):fallback?'一般英文資料':'未收錄',language:known?.rule?'zh':meta?.language||(fallback?'en':'')};}
  const abilitiesFor=p=>{const s=speciesMap.get(p.id),names=[...new Set([...(p.abilities||[]),...Object.values(s.abilities||{})].map(x=>G.abilities.get(id(x))?.name).filter(Boolean))];return names.length?names:['No Ability'];};
  const movesFor=p=>p.moves.map(k=>({id:k,info:data.moves[k],calc:G.moves.get(id(k))})).filter(x=>x.calc&&x.calc.category!=='Status');
  const natures=[...G.natures].map(n=>n.name);
  function defaultSide(p,moveId,item=''){const moves=movesFor(p);return {id:p.id,level:50,hp:100,ivs:Object.fromEntries(statKeys.map(k=>[k,31])),evs:Object.fromEntries(statKeys.map(k=>[k,0])),boosts:Object.fromEntries(statKeys.slice(1).map(k=>[k,0])),passed:Object.fromEntries(statKeys.slice(1).map(k=>[k,0])),nature:'Serious',ability:abilitiesFor(p)[0],abilityOn:false,item,status:'',move:moves.find(m=>id(m.id)===id(moveId))?.id||moves[0].id,hits:0,crit:false,reflect:false,screen:false,veil:false,tailwind:false,protect:false,charge:false};}
  function defaults(){const a=byId(445)||roster[0],b=byId(887)||roster[1]||roster[0];return {attacker:0,sides:[defaultSide(a,'dragonclaw',''),defaultSide(b,'dragonclaw','choicescarf')],weather:'',terrain:'',gravity:false,magicRoom:false,wonderRoom:false,trickRoom:false,comparison:'choiceband'};}
  function pokemon(s){const species=speciesMap.get(s.id);if(!species)throw Error('不支援此寶可夢型態');const boosts=Object.fromEntries(statKeys.slice(1).map(k=>[k,clamp(Number(s.boosts[k])+Number(s.passed[k]),-6,6)]));const options={level:s.level,nature:s.nature,ivs:s.ivs,evs:s.evs,boosts,ability:s.ability,abilityOn:s.abilityOn,item:itemMap.get(s.item)?.name,status:s.status};const first=new C.Pokemon(G,species.name,options);return new C.Pokemon(G,species.name,{...options,curHP:clamp(s.exactHp??Math.round(first.maxHP()*s.hp/100),1,first.maxHP())});}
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
    const damage=result.damage;
    const hitRolls=typeof damage==='number'?[[damage]]:Array.isArray(damage[0])?damage:damage.length<16?damage.map(value=>[value]):[damage];
    return {dist,hitRolls,min:range[0],max:range[1],mean:dist.reduce((s,r)=>s+r.damage*r.prob,0),hp:defender.curHP(),maxHp:defender.maxHP(),attackerHp:attacker.curHP(),attackerMaxHp:attacker.maxHP(),threshold:chance(dist,defender.curHP()),move:result.move,attackerSpeed:result.attacker.stats.spe,defenderSpeed:result.defender.stats.spe,desc:result.rawDesc,baseAccuracy:data.moves[a.move]?.accuracy??null};
  }
  function simulateTurns(state, turns=3, accuracyOverride=null, initial=analyze(state)) {
    const attacker=state.sides[state.attacker], targetIndex=1-state.attacker, defender=state.sides[targetIndex];
    const maxHp=initial.maxHp, ability=id(defender.ability), attackAbility=id(attacker.ability);
    const suppressed=attackAbility==='neutralizinggas'||ability==='neutralizinggas';
    const ignoresAbility=['moldbreaker','teravolt','turboblaze','neutralizinggas'].includes(attackAbility)||['sunsteelstrike','moongeistbeam','photongeyser'].includes(id(attacker.move));
    const sturdy=ability==='sturdy'&&!ignoresAbility;
    const item=state.magicRoom||ability==='klutz'&&!suppressed?'':defender.item;
    const types=pokemon(defender).types;
    const grounded=state.gravity||item==='ironball'||(!types.includes('Flying')&&(ability!=='levitate'||suppressed)&&item!=='airballoon');
    const amount=divisor=>Math.max(1,Math.floor(maxHp/divisor));
    const itemRecovery=item==='leftovers'||item==='blacksludge'&&types.includes('Poison')?amount(16):0;
    let fieldRecovery=state.terrain==='Grassy'&&grounded?amount(16):0;
    const weatherSuppressed=[attackAbility,ability].some(a=>a==='airlock'||a==='cloudnine')&&!suppressed;
    if(!suppressed&&!weatherSuppressed){
      if(ability==='raindish'&&state.weather==='Rain'||ability==='icebody'&&state.weather==='Hail')fieldRecovery+=amount(16);
      if(ability==='dryskin'&&state.weather==='Rain')fieldRecovery+=amount(8);
    }
    let defaultAccuracy=initial.baseAccuracy??100;
    const moveId=id(attacker.move);
    const rainPerfect=!weatherSuppressed&&state.weather==='Rain'&&['thunder','hurricane'].includes(moveId);
    const hailPerfect=!weatherSuppressed&&state.weather==='Hail'&&moveId==='blizzard';
    const alwaysHits=rainPerfect||hailPerfect||['aerialace','aurasphere','clearsmog','disarmingvoice','feintattack','magicalleaf','magnetbomb','shadowpunch','shockwave','smartstrike','swift','vitalthrow'].includes(moveId);
    const noGuard=!suppressed&&(attackAbility==='noguard'||ability==='noguard');
    const weatherEvasion=!weatherSuppressed&&!ignoresAbility&&(
      ability==='sandveil'&&state.weather==='Sand'||ability==='snowcloak'&&state.weather==='Hail');
    if(!weatherSuppressed&&['thunder','hurricane'].includes(moveId)) {
      if(state.weather==='Sun')defaultAccuracy=50;
    }
    if(state.gravity)defaultAccuracy*=5/3;
    if(weatherEvasion)defaultAccuracy*=0.8;
    if(alwaysHits||noGuard)defaultAccuracy=100;
    const accuracy=clamp((accuracyOverride??defaultAccuracy)/100,0,1);
    const encode=(hp,used)=>hp*2+Number(used);
    const initialKey=encode(initial.hp,false), rollsCache=new Map();
    function getRolls(key){
      if(!rollsCache.has(key)){
        const hp=Math.floor(key/2), used=key%2===1;
        const result=key===initialKey?initial:analyze({...state,sides:state.sides.map((side,i)=>i===targetIndex?{...side,exactHp:hp,item:used?'':side.item}:side)});
        rollsCache.set(key,result.hitRolls.map(roll=>pmf([roll])));
      }
      return rollsCache.get(key);
    }
    const add=(map,key,p)=>{if(p>0)map.set(key,(map.get(key)||0)+p);};
    let distribution=new Map([[initialKey,1]]), ko=0;
    const history=[{turn:0,ko:0,meanHp:initial.hp}];
    for(let turn=1;turn<=turns;turn++){
      const afterAttack=new Map();
      for(const [key,probability] of distribution){
        const perHit=Boolean(initial.move.multiaccuracy);
        let active=new Map([[key,probability*(perHit?1:accuracy)]]);
        if(!perHit)add(afterAttack,key,probability*(1-accuracy));
        for(const roll of getRolls(key)){
          const next=new Map();
          for(const [hitKey,p] of active){
            const hp=Math.floor(hitKey/2), used=hitKey%2===1;
            if(perHit)add(afterAttack,hitKey,p*(1-accuracy));
            for(const {damage,prob} of roll){
              const weight=p*prob*(perHit?accuracy:1);
              if(weight===0)continue;
              if(damage<hp)add(next,encode(hp-damage,used),weight);
              else if(hp===maxHp&&(sturdy||item==='focussash'&&!used))add(next,encode(1,used||!sturdy),weight);
              else ko+=weight;
            }
          }
          active=next;
        }
        for(const [key,p] of active)add(afterAttack,key,p);
      }
      distribution=new Map();
      for(const [key,p] of afterAttack){
        const hp=Math.floor(key/2), used=key%2===1;
        const afterSludge=Math.min(maxHp,hp+fieldRecovery)-(item==='blacksludge'&&!types.includes('Poison')&&(ability!=='magicguard'||suppressed)?amount(8):0);
        if(afterSludge<=0)ko+=p;
        else add(distribution,encode(Math.min(maxHp,afterSludge+itemRecovery),used),p);
      }
      const meanHp=[...distribution].reduce((sum,[key,p])=>sum+Math.floor(key/2)*p,0);
      history.push({turn,ko:clamp(ko,0,1),meanHp});
    }
    return {history,accuracy,recovery:fieldRecovery+itemRecovery};
  }
  function variations(state,itemIds){return [...new Set(itemIds)].filter(x=>itemById(x)).map(item=>{const next=structuredClone(state);next.sides[next.attacker].item=item;return {item,...analyze(next)};});}
  function statPair(state,move=G.moves.get(id(state.sides[state.attacker].move))){const physical=move.category==='Physical';return {category:physical?'物理':'特殊',atk:move.overrideOffensiveStat||(physical?'atk':'spa'),def:move.overrideDefensiveStat||(physical?'def':'spd'),atkSide:move.overrideOffensivePokemon==='target'?1-state.attacker:state.attacker,defSide:move.overrideDefensivePokemon==='source'?state.attacker:1-state.attacker};}
  function stagedStat(s,key,raw){if(key==='hp')return {value:raw,stage:0};const stage=clamp(Number(s.boosts[key])+Number(s.passed[key]),-6,6);return {stage,value:Math.max(1,Math.floor(raw*(stage>=0?(2+stage)/2:2/(2-stage))))};}
  function stages(state,move){const pair=statPair(state,move),{atk,def,atkSide,defSide}=pair,a=state.sides[atkSide],b=state.sides[defSide];const values=v=>[...new Set([-6,-4,-2,0,2,4,6,v])].sort((x,y)=>x-y);const xs=values(a.boosts[atk]),ys=values(b.boosts[def]),cells=[];for(const y of ys)for(const x of xs){const s=structuredClone(state);s.sides[atkSide].boosts[atk]=x;s.sides[defSide].boosts[def]=y;const r=analyze(s);cells.push({x,y,threshold:r.threshold,mean:r.mean});}return {xs,ys,cells,...pair};}
  root.AC9Scenario={G,C,roster,byId,items,itemById,itemEffect,abilityInfo,abilitiesFor,movesFor,natures,defaultSide,defaults,statKeys,statNames,statPair,stagedStat,pokemon,analyze,simulateTurns,chance,variations,stages,pmf};
})(typeof window!=='undefined'?window:globalThis);
