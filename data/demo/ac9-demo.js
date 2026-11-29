/* Curated Gen 8 Sword/Shield demonstration roster. Species BASE stats, not calculated stats.
 * Source references: PokéAPI / Pokémon Showdown. No live requests at runtime.
 * Each move list is a curated learning subset, NOT a complete version-legal learnset.
 */
(typeof window !== "undefined" ? window : globalThis).AC9_DEMO = {
  generation: 8, versionGroup: 'sword-shield', level: 50,
  roster: [
    {id:445,name:'烈咬陸鯊',en:'Garchomp',types:['Dragon','Ground'],stats:[108,130,95,80,85,102],moves:['earthquake','dragonclaw','stoneedge','firefang'],enemyMove:'dragonclaw'},
    {id:887,name:'多龍巴魯托',en:'Dragapult',types:['Dragon','Ghost'],stats:[88,120,75,100,75,142],moves:['dragonclaw','shadowball','flamethrower','uturn'],enemyMove:'dragonclaw'},
    {id:823,name:'鋼鎧鴉',en:'Corviknight',types:['Flying','Steel'],stats:[98,87,105,53,85,67],moves:['drillpeck','ironhead','uturn'],enemyMove:'drillpeck'},
    {id:748,name:'超壞星',en:'Toxapex',types:['Poison','Water'],stats:[50,63,152,53,142,35],moves:['scald','sludgebomb','surf','icebeam'],enemyMove:'scald'},
    {id:530,name:'龍頭地鼠',en:'Excadrill',types:['Ground','Steel'],stats:[110,135,60,50,65,88],moves:['earthquake','ironhead','rockslide','xscissor'],enemyMove:'earthquake'},
    {id:635,name:'三首惡龍',en:'Hydreigon',types:['Dark','Dragon'],stats:[92,105,90,125,90,98],moves:['darkpulse','dragonpulse','flamethrower','flashcannon'],enemyMove:'darkpulse'}
  ],
  moves: {
    earthquake:{name:'地震',en:'Earthquake',type:'Ground',category:'physical',power:100,accuracy:100,contact:false},
    dragonclaw:{name:'龍爪',en:'Dragon Claw',type:'Dragon',category:'physical',power:80,accuracy:100,contact:true},
    stoneedge:{name:'尖石攻擊',en:'Stone Edge',type:'Rock',category:'physical',power:100,accuracy:80,contact:false},
    firefang:{name:'火焰牙',en:'Fire Fang',type:'Fire',category:'physical',power:65,accuracy:95,contact:true},
    shadowball:{name:'暗影球',en:'Shadow Ball',type:'Ghost',category:'special',power:80,accuracy:100,contact:false},
    flamethrower:{name:'噴射火焰',en:'Flamethrower',type:'Fire',category:'special',power:90,accuracy:100,contact:false},
    uturn:{name:'急速折返',en:'U-turn',type:'Bug',category:'physical',power:70,accuracy:100,contact:true},
    drillpeck:{name:'啄鑽',en:'Drill Peck',type:'Flying',category:'physical',power:80,accuracy:100,contact:true},
    ironhead:{name:'鐵頭',en:'Iron Head',type:'Steel',category:'physical',power:80,accuracy:100,contact:true},
    scald:{name:'熱水',en:'Scald',type:'Water',category:'special',power:80,accuracy:100,contact:false},
    sludgebomb:{name:'污泥炸彈',en:'Sludge Bomb',type:'Poison',category:'special',power:90,accuracy:100,contact:false},
    surf:{name:'衝浪',en:'Surf',type:'Water',category:'special',power:90,accuracy:100,contact:false},
    icebeam:{name:'冰凍光束',en:'Ice Beam',type:'Ice',category:'special',power:90,accuracy:100,contact:false},
    rockslide:{name:'岩崩',en:'Rock Slide',type:'Rock',category:'physical',power:75,accuracy:90,contact:false},
    xscissor:{name:'十字剪',en:'X-Scissor',type:'Bug',category:'physical',power:80,accuracy:100,contact:true},
    darkpulse:{name:'惡之波動',en:'Dark Pulse',type:'Dark',category:'special',power:80,accuracy:100,contact:false},
    dragonpulse:{name:'龍之波動',en:'Dragon Pulse',type:'Dragon',category:'special',power:85,accuracy:100,contact:false},
    flashcannon:{name:'加農光炮',en:'Flash Cannon',type:'Steel',category:'special',power:80,accuracy:100,contact:false}
  },
  items: [
    {id:'none',name:'不攜帶',en:'No Item',group:'baseline',tag:'基準',rule:'沒有攜帶物效果',risk:'無額外限制'},
    {id:'choice-band',name:'講究頭帶',en:'Choice Band',group:'damage',tag:'物攻 ×1.5',rule:'物理攻擊能力 ×1.5',risk:'出招後鎖定單一招式，直到換下或解除鎖定'},
    {id:'choice-specs',name:'講究眼鏡',en:'Choice Specs',group:'damage',tag:'特攻 ×1.5',rule:'特殊攻擊能力 ×1.5',risk:'出招後鎖定單一招式，直到換下或解除鎖定'},
    {id:'choice-scarf',name:'講究圍巾',en:'Choice Scarf',group:'speed',tag:'速度 ×1.5',rule:'速度 ×1.5',risk:'出招後鎖定單一招式，直到換下或解除鎖定'},
    {id:'life-orb',name:'生命寶珠',en:'Life Orb',group:'damage',tag:'傷害 ×1.3',rule:'造成攻擊傷害時，傷害約 ×1.3',risk:'成功使攻擊招式造成傷害後通常損失最大 HP 的 10%'},
    {id:'expert-belt',name:'達人帶',en:'Expert Belt',group:'damage',tag:'剋屬 ×1.2',rule:'攻擊對手屬性效果絕佳時，傷害 ×1.2',risk:'未達效果絕佳不加成'},
    {id:'leftovers',name:'吃剩的東西',en:'Leftovers',group:'survival',tag:'每回合 +1/16 HP',rule:'回合結束恢復約 1/16 最大 HP',risk:'對立即輸出與速度沒有直接加成'},
    {id:'assault-vest',name:'突擊背心',en:'Assault Vest',group:'survival',tag:'特防 ×1.5',rule:'特防 ×1.5',risk:'不可選擇變化類招式'},
    {id:'focus-sash',name:'氣勢披帶',en:'Focus Sash',group:'survival',tag:'滿血防一擊',rule:'滿血受到原本致命的單次招式傷害時保留 1 HP',risk:'滿血及單次攻擊等條件必要；觸發後消耗'},
    {id:'sitrus-berry',name:'文柚果',en:'Sitrus Berry',group:'survival',tag:'半血回復 1/4',rule:'HP 不高於一半時恢復約 1/4 最大 HP',risk:'條件式、一次性'},
    {id:'rocky-helmet',name:'凸凸頭盔',en:'Rocky Helmet',group:'survival',tag:'接觸反傷',rule:'受到接觸招式傷害時，攻擊方損失約 1/6 最大 HP',risk:'對非接觸招式無反傷'},
    {id:'muscle-band',name:'力量頭帶',en:'Muscle Band',group:'damage',tag:'物理傷害 ×1.1',rule:'物理招式造成的傷害 ×1.1',risk:'對特殊招式無效果'},
    {id:'wise-glasses',name:'博識眼鏡',en:'Wise Glasses',group:'damage',tag:'特殊傷害 ×1.1',rule:'特殊招式造成的傷害 ×1.1',risk:'對物理招式無效果'},
    {id:'shell-bell',name:'貝殼之鈴',en:'Shell Bell',group:'survival',tag:'傷害回復 1/8',rule:'成功造成直接傷害後，按實際造成傷害的約 1/8 回復 HP',risk:'未造成傷害無法觸發；正式對戰有例外情況'},
    {id:'black-sludge',name:'黑色污泥',en:'Black Sludge',group:'survival',tag:'毒系回復 / 其他扣血',rule:'毒屬性每回合回復約 1/16 最大 HP；非毒屬性每回合損失約 1/8',risk:'非毒屬性會受到持續傷害'},
    {id:'eviolite',name:'進化奇石',en:'Eviolite',group:'survival',tag:'未進化完成防禦 ×1.5',rule:'對仍可進化的寶可夢，其防禦與特防各 ×1.5',risk:'已無法再進化者完全沒有加成'},
    {id:'silk-scarf',name:'絲綢圍巾',en:'Silk Scarf',group:'type',boostType:'Normal',tag:'一般傷害 ×1.2',rule:'一般屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'charcoal',name:'木炭',en:'Charcoal',group:'type',boostType:'Fire',tag:'火傷害 ×1.2',rule:'火屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'mystic-water',name:'神秘水滴',en:'Mystic Water',group:'type',boostType:'Water',tag:'水傷害 ×1.2',rule:'水屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'magnet',name:'磁鐵',en:'Magnet',group:'type',boostType:'Electric',tag:'電傷害 ×1.2',rule:'電屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'miracle-seed',name:'奇跡種子',en:'Miracle Seed',group:'type',boostType:'Grass',tag:'草傷害 ×1.2',rule:'草屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'never-melt-ice',name:'不融冰',en:'Never-Melt Ice',group:'type',boostType:'Ice',tag:'冰傷害 ×1.2',rule:'冰屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'black-belt',name:'黑帶',en:'Black Belt',group:'type',boostType:'Fighting',tag:'格鬥傷害 ×1.2',rule:'格鬥屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'poison-barb',name:'毒針',en:'Poison Barb',group:'type',boostType:'Poison',tag:'毒傷害 ×1.2',rule:'毒屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'soft-sand',name:'柔軟沙子',en:'Soft Sand',group:'type',boostType:'Ground',tag:'地面傷害 ×1.2',rule:'地面屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'sharp-beak',name:'銳利鳥嘴',en:'Sharp Beak',group:'type',boostType:'Flying',tag:'飛行傷害 ×1.2',rule:'飛行屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'twisted-spoon',name:'彎曲的湯匙',en:'Twisted Spoon',group:'type',boostType:'Psychic',tag:'超能力傷害 ×1.2',rule:'超能力屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'silver-powder',name:'銀粉',en:'Silver Powder',group:'type',boostType:'Bug',tag:'蟲傷害 ×1.2',rule:'蟲屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'hard-stone',name:'硬石頭',en:'Hard Stone',group:'type',boostType:'Rock',tag:'岩石傷害 ×1.2',rule:'岩石屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'spell-tag',name:'詛咒之符',en:'Spell Tag',group:'type',boostType:'Ghost',tag:'幽靈傷害 ×1.2',rule:'幽靈屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'dragon-fang',name:'龍之牙',en:'Dragon Fang',group:'type',boostType:'Dragon',tag:'龍傷害 ×1.2',rule:'龍屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'black-glasses',name:'黑色眼鏡',en:'Black Glasses',group:'type',boostType:'Dark',tag:'惡傷害 ×1.2',rule:'惡屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'metal-coat',name:'金屬膜',en:'Metal Coat',group:'type',boostType:'Steel',tag:'鋼傷害 ×1.2',rule:'鋼屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'},
    {id:'pixie-plate',name:'妖精石板',en:'Pixie Plate',group:'type',boostType:'Fairy',tag:'妖精傷害 ×1.2',rule:'妖精屬性招式傷害 ×1.2',risk:'僅對指定屬性的攻擊有效'}
  ],
  // Complete relevant attack effectiveness mapping for types used in curated demo (default = 1).
  typeTable: {
    Normal: {Rock:.5,Ghost:0,Steel:.5},
    Fire: {Fire:.5,Water:.5,Grass:2,Ice:2,Bug:2,Rock:.5,Dragon:.5,Steel:2},
    Water: {Fire:2,Water:.5,Grass:.5,Ground:2,Rock:2,Dragon:.5},
    Electric: {Water:2,Electric:.5,Grass:.5,Ground:0,Flying:2,Dragon:.5},
    Grass: {Fire:.5,Water:2,Grass:.5,Poison:.5,Ground:2,Flying:.5,Bug:.5,Rock:2,Dragon:.5,Steel:.5},
    Ice: {Fire:.5,Water:.5,Grass:2,Ice:.5,Ground:2,Flying:2,Dragon:2,Steel:.5},
    Fighting: {Normal:2,Ice:2,Poison:.5,Flying:.5,Psychic:.5,Bug:.5,Rock:2,Ghost:0,Dark:2,Steel:2,Fairy:.5},
    Poison: {Grass:2,Poison:.5,Ground:.5,Rock:.5,Ghost:.5,Steel:0,Fairy:2},
    Ground: {Fire:2,Electric:2,Grass:.5,Poison:2,Flying:0,Bug:.5,Rock:2,Steel:2},
    Flying: {Electric:.5,Grass:2,Fighting:2,Bug:2,Rock:.5,Steel:.5},
    Psychic: {Fighting:2,Poison:2,Psychic:.5,Dark:0,Steel:.5},
    Bug: {Fire:.5,Grass:2,Fighting:.5,Poison:.5,Flying:.5,Psychic:2,Ghost:.5,Dark:2,Steel:.5,Fairy:.5},
    Rock: {Fire:2,Ice:2,Fighting:.5,Ground:.5,Flying:2,Bug:2,Steel:.5},
    Ghost: {Normal:0,Psychic:2,Ghost:2,Dark:.5},
    Dragon: {Dragon:2,Steel:.5,Fairy:0},
    Dark: {Fighting:.5,Psychic:2,Ghost:2,Dark:.5,Fairy:.5},
    Steel: {Fire:.5,Water:.5,Electric:.5,Ice:2,Rock:2,Steel:.5,Fairy:2},
    Fairy: {Fire:.5,Fighting:2,Poison:.5,Dragon:2,Dark:2,Steel:.5}
  }
};

if (typeof module !== "undefined" && module.exports) module.exports = globalThis.AC9_DEMO;
