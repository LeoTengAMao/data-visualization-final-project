const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;require('../vendor/smogon-data.min.js');require('../vendor/smogon-calc.min.js');require('../data/ac9-demo.js');require('../data/ac9-data.js');require('../data/effects.js');require('../scenario-engine.js');const S=AC9Scenario;
const state=()=>S.defaults();
test('Gen 8 distribution agrees with Smogon range and sums to 100%',()=>{const r=S.analyze(state());assert.ok(S.roster.length>600);assert.equal(r.min,r.dist[0].damage);assert.equal(r.max,r.dist.at(-1).damage);assert.ok(Math.abs(r.dist.reduce((s,x)=>s+x.prob,0)-1)<1e-10);assert.ok(r.threshold>=0&&r.threshold<=1);});
test('item, EV and IV change damage; copy based item comparison does not mutate state',()=>{const s=state(),base=S.analyze(s),rows=S.variations(s,['','lifeorb','choiceband']);assert.equal(s.sides[0].item,'');assert.ok(rows[1].max>base.max&&rows[2].max>base.max);s.sides[0].evs.atk=252;const ev=S.analyze(s);assert.ok(ev.max>base.max);s.sides[0].ivs.atk=0;assert.ok(S.analyze(s).max<ev.max);});
test('left and right attack roles and actual current HP change threshold',()=>{const s=state(),r=S.analyze(s);s.sides[1].hp=10;assert.ok(S.analyze(s).threshold>=r.threshold);s.attacker=1;const rev=S.analyze(s);assert.equal(rev.maxHp,S.pokemon(s.sides[0]).maxHP());assert.equal(rev.attackerHp,S.pokemon(s.sides[1]).curHP());});
test('inherited boosts and direct boosts combine and respect +6',()=>{const s=state();s.sides[0].passed.atk=2;const p=S.analyze(s);s.sides[0].passed.atk=0;s.sides[0].boosts.atk=2;assert.equal(S.analyze(s).max,p.max);s.sides[0].passed.atk=6;s.sides[0].boosts.atk=6;const high=S.analyze(s);s.sides[0].passed.atk=0;assert.equal(high.max,S.analyze(s).max);});
test('reflect, protect and weather affect damage',()=>{const s=state(),base=S.analyze(s);s.sides[1].reflect=true;assert.ok(S.analyze(s).max<base.max);s.sides[1].protect=true;assert.equal(S.analyze(s).max,0);s.sides[0]=S.defaultSide(S.byId(635),'flamethrower','');s.sides[1].protect=false;s.weather='Sun';const sunny=S.analyze(s).max;s.weather='Rain';assert.ok(S.analyze(s).max<sunny);});
test('ability immunity and gravity influence applicable moves',()=>{const s=state();s.sides[0]=S.defaultSide(S.byId(445),'earthquake','');s.sides[1]=S.defaultSide(S.byId(635),'darkpulse','');s.sides[1].ability='Levitate';assert.equal(S.analyze(s).max,0);s.gravity=true;assert.ok(S.analyze(s).max>0);});
test('multihit independent convolution, fixed damage and heatmap bounds',()=>{const p=S.pmf([[1,2],[1,2]]);assert.deepEqual(p,[{damage:2,prob:.25},{damage:3,prob:.5},{damage:4,prob:.25}]);assert.deepEqual(S.pmf([5,6]),[{damage:11,prob:1}]);const s=state(),h=S.stages(s);assert.equal(h.cells.length,h.xs.length*h.ys.length);assert.ok(h.cells.every(c=>c.threshold>=0&&c.threshold<=1));const center=h.cells.find(c=>c.x===0&&c.y===0);assert.equal(center.threshold,S.analyze(s).threshold);});
test('all listed species and distinct moves calculate finite distributions matching engine ranges',()=>{const seen=new Set();function verify(p,move){const s=state();s.sides[0]=S.defaultSide(p,move,'');const r=S.analyze(s);assert.ok(Number.isFinite(r.mean),`${p.en}: ${move}`);assert.equal(r.min,r.dist[0].damage);assert.equal(r.max,r.dist.at(-1).damage);}for(const p of S.roster){verify(p,'');for(const m of S.movesFor(p)){if(!seen.has(m.id)){seen.add(m.id);verify(p,m.id);}}}assert.ok(seen.size>350);});
test('ability and item effect descriptions are offline and explicit about missing data',()=>{assert.equal(S.abilityInfo('Rough Skin').name,'粗糙皮膚');assert.match(S.abilityInfo('Rough Skin').description,/1\/8/);assert.match(S.abilityInfo('Sand Veil').description,/沙暴/);assert.match(S.itemEffect('choicescarf').description,/1.5/);assert.match(S.itemEffect('').description,/未攜帶/);assert.equal(S.itemEffect('unknown').source,'未收錄');assert.equal(S.itemEffect('leek').language,'zh');});
test('every selectable species ability has a description and unavailable item data is identified',()=>{const abilities=new Set(S.roster.flatMap(S.abilitiesFor));assert.ok(abilities.size>200);for(const a of abilities)assert.notEqual(S.abilityInfo(a).source,'未收錄',a);assert.ok(S.items.filter(x=>S.itemEffect(x.id).source!=='未收錄').length>500);});
test('physical, special and override moves select the correct stat pair',()=>{const s=state();assert.deepEqual(S.statPair(s),{category:'物理',atk:'atk',def:'def',atkSide:0,defSide:1});s.sides[0].move='fire-blast';assert.deepEqual(S.statPair(s),{category:'特殊',atk:'spa',def:'spd',atkSide:0,defSide:1});s.sides[0].move='body-press';assert.equal(S.statPair(s).atk,'def');s.sides[0].move='foul-play';assert.equal(S.statPair(s).atkSide,1);s.sides[0].move='psyshock';assert.equal(S.statPair(s).def,'def');const a=s.sides[0];a.boosts.atk=2;a.passed.atk=-1;assert.deepEqual(S.stagedStat(a,'atk',100),{stage:1,value:150});});
test('Focus Sash, Sturdy, misses and repeated attacks preserve probability',()=>{
  const s=state();s.sides[0].item='choiceband';s.sides[1].item='focussash';
  const sash=S.simulateTurns(s,3,50).history;
  assert.deepEqual(sash.map(t=>t.ko),[0,0,.25,.5]);
  assert.equal(S.simulateTurns(s,1,100).history[1].meanHp,1);
  s.magicRoom=true;assert.ok(S.simulateTurns(s,1,100).history[1].ko>0);
  s.magicRoom=false;s.sides[1].item='';s.sides[1].ability='Sturdy';
  assert.equal(S.simulateTurns(s,1,100).history[1].ko,0);
  s.sides[0].ability='Mold Breaker';assert.equal(S.simulateTurns(s,1,100).history[1].ko,1);
});
test('missed attacks still allow recovery; recovery is capped and never revives',()=>{
  const s=state();s.sides[1].hp=50;s.sides[1].item='leftovers';s.terrain='Grassy';
  const result=S.simulateTurns(s,5,0),starting=result.history[0].meanHp;
  assert.equal(result.recovery,20);assert.equal(result.history[1].meanHp,starting+20);
  assert.equal(result.history[5].meanHp,S.analyze(s).maxHp);
  assert.equal(S.simulateTurns(s,2,100).history[2].meanHp,0);
});
test('multi-hit damage can KO after the first hit triggers Focus Sash',()=>{
  const s=state();s.sides[1].item='focussash';
  const initial={...S.analyze(s),hitRolls:[[200],[200]]};
  assert.equal(S.simulateTurns(s,1,100,initial).history[1].ko,1);
});
test('Sand Veil applies only in sandstorm and respects bypasses and manual accuracy',()=>{
  const s=state();s.sides[1].ability='Sand Veil';
  assert.equal(S.simulateTurns(s,1).accuracy,1);
  s.weather='Sand';assert.equal(S.simulateTurns(s,1).accuracy,.8);
  assert.equal(S.simulateTurns(s,1,60).accuracy,.6);
  s.sides[0].ability='Mold Breaker';assert.equal(S.simulateTurns(s,1).accuracy,1);
  s.sides[0].ability='No Guard';assert.equal(S.simulateTurns(s,1).accuracy,1);
  s.sides[0].ability='Rough Skin';s.sides[1].ability='Snow Cloak';s.weather='Hail';
  assert.equal(S.simulateTurns(s,1).accuracy,.8);
});

test('Gible egg moves survive two evolutions and can be calculated', () => {
  for (const id of [443, 444, 445]) {
    const p = S.byId(id);
    assert.ok(S.movesFor(p).some(m => m.id === 'metal-claw'));
    assert.deepEqual(p.moveSources['metal-claw'], [443, [2]]);
  }
  const s = state();
  s.sides[0].move = 'metal-claw';
  const r = S.analyze(s);
  assert.deepEqual([r.min, r.max], [30, 36]);
});

test('move sources stay on the right regional branch and lists are uncapped', () => {
  const roster = AC9_DATA.roster;
  const find = name => roster.find(p => p.en === name);
  assert.ok(S.movesFor(S.byId(6)).length > 48);
  for (const [name, ancestor] of [['perrserker','meowth-galar'], ['persian','meowth']]) {
    const p = find(name);
    const sources = new Set(Object.values(p.moveSources).map(([id]) => id));
    assert.ok(sources.has(find(ancestor).id));
    assert.ok([...sources].every(id => id === p.id || id === find(ancestor).id));
  }
  for (const p of roster) {
    assert.equal(new Set(p.moves).size, p.moves.length);
    assert.deepEqual(Object.keys(p.moveSources).sort(), [...p.moves].sort());
  }
});
