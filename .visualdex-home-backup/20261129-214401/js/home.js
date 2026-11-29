/* Pokémon VisualDex homepage: no remote requests, no build step, file:// compatible. */
(function(){
  'use strict';
  const config=window.VisualDexHomeConfig||{modules:[],licensedBgmPath:''};
  const $=id=>document.getElementById(id);
  const entries=[
    {id:25,name:'皮卡丘',en:'Pikachu',types:['Electric'],stats:[35,55,40,50,50,90]},
    {id:6,name:'噴火龍',en:'Charizard',types:['Fire','Flying'],stats:[78,84,78,109,85,100]},
    {id:3,name:'妙蛙花',en:'Venusaur',types:['Grass','Poison'],stats:[80,82,83,100,100,80]},
    {id:9,name:'水箭龜',en:'Blastoise',types:['Water'],stats:[79,83,100,85,105,78]},
    {id:133,name:'伊布',en:'Eevee',types:['Normal'],stats:[55,55,50,45,65,55]},
    {id:94,name:'耿鬼',en:'Gengar',types:['Ghost','Poison'],stats:[60,65,60,130,75,110]},
    {id:448,name:'路卡利歐',en:'Lucario',types:['Fighting','Steel'],stats:[70,110,70,115,70,90]},
    {id:445,name:'烈咬陸鯊',en:'Garchomp',types:['Dragon','Ground'],stats:[108,130,95,80,85,102]},
    {id:887,name:'多龍巴魯托',en:'Dragapult',types:['Dragon','Ghost'],stats:[88,120,75,100,75,142]},
    {id:823,name:'鋼鎧鴉',en:'Corviknight',types:['Flying','Steel'],stats:[98,87,105,53,85,67]},
    {id:748,name:'超壞星',en:'Toxapex',types:['Poison','Water'],stats:[50,63,152,53,142,35]},
    {id:530,name:'龍頭地鼠',en:'Excadrill',types:['Ground','Steel'],stats:[110,135,60,50,65,88]},
    {id:635,name:'三首惡龍',en:'Hydreigon',types:['Dark','Dragon'],stats:[92,105,90,125,90,98]}
  ];
  const typeNames={Normal:'一般',Fire:'火',Water:'水',Electric:'電',Grass:'草',Ice:'冰',Fighting:'格鬥',Poison:'毒',Ground:'地面',Flying:'飛行',Psychic:'超能力',Bug:'蟲',Rock:'岩石',Ghost:'幽靈',Dragon:'龍',Dark:'惡',Steel:'鋼',Fairy:'妖精'};
  const typeColors={Normal:'#8c95a1',Fire:'#fb7b45',Water:'#4a98df',Electric:'#e3b73d',Grass:'#62ad70',Ice:'#67c8c7',Fighting:'#c56e59',Poison:'#a573b7',Ground:'#bc9864',Flying:'#8196d7',Psychic:'#d5789f',Bug:'#8ba94b',Rock:'#b28b69',Ghost:'#6d6eaa',Dragon:'#627ec2',Dark:'#6c778b',Steel:'#659da3',Fairy:'#da8dbe'};
  const statNames=['HP','攻擊','防禦','特攻','特防','速度'];
  const statColors=['#ef7c72','#f2ac5e','#e4c867','#67b7a4','#6da9cf','#988ad7'];
  let selected=entries[0], shiny=false;
  function safeText(node,value){node.textContent=value;}
  function renderModules(){
    const grid=$('module-grid'); grid.textContent='';
    for(const m of config.modules){
      const a=document.createElement('a'); a.href=m.href; a.className='module-card theme-'+(m.theme||'blue');
      const head=document.createElement('div');head.className='module-head';
      const id=document.createElement('span');id.className='module-id';id.textContent=m.id;
      const tag=document.createElement('span');tag.className='module-state '+(m.status==='ready'?'live':'pending');tag.textContent=m.status==='ready'?'可使用':'待組員整合';head.append(id,tag);
      const artwork=document.createElement('div');artwork.className='module-art';artwork.setAttribute('aria-hidden','true');
      const symbol=document.createElement('div');symbol.className='module-symbol';symbol.textContent=m.icon||'◈';artwork.append(symbol);
      const en=document.createElement('small');en.className='module-en';en.textContent=m.en;
      const title=document.createElement('h3');title.textContent=m.title;
      const p=document.createElement('p');p.textContent=m.description;
      const keywords=document.createElement('div');keywords.className='module-tags';for(const k of m.keywords||[]){const s=document.createElement('span');s.textContent=k;keywords.append(s);}
      const foot=document.createElement('div');foot.className='module-footer';foot.append(document.createTextNode(m.status==='ready'?'進入互動分析':'查看整合預留頁'));const arrow=document.createElement('span');arrow.textContent='↗';foot.append(arrow);
      a.append(head,artwork,en,title,p,keywords,foot);grid.append(a);
    }
  }
  function badge(type){const b=document.createElement('span');b.className='type-tag';b.style.setProperty('--type-color',typeColors[type]||'#888');b.textContent=typeNames[type]||type;return b;}
  function setImage(img,fallback,id,isShiny){
    const src=`assets/images/pokemon/${isShiny?'shiny/':''}${id}.png`;
    img.onload=()=>{img.hidden=false;fallback.hidden=true;};
    img.onerror=()=>{img.hidden=true;fallback.hidden=false;};
    img.hidden=true;fallback.hidden=false;img.alt=`${entries.find(p=>p.id===id)?.name||'寶可夢'}${isShiny?'（色違）':''}`;img.src=src;
  }
  function createDexTile(p){
    const tile=document.createElement('button');tile.type='button';tile.className='dex-tile'+(p.id===selected.id?' chosen':'');tile.setAttribute('role','listitem');tile.setAttribute('aria-label',`#${p.id} ${p.name}`);tile.setAttribute('aria-pressed',String(p.id===selected.id));
    const thumb=document.createElement('div');thumb.className='tile-thumb';thumb.style.setProperty('--tile-accent',typeColors[p.types[0]]||'#6a9');
    const pic=document.createElement('img');pic.loading='lazy';pic.alt='';pic.hidden=true;const fb=document.createElement('div');fb.className='tile-fallback';fb.textContent=String(p.id).padStart(3,'0');thumb.append(pic,fb);setImage(pic,fb,p.id,shiny);
    const text=document.createElement('div');text.className='tile-text';const num=document.createElement('small');num.textContent='#'+String(p.id).padStart(3,'0');const name=document.createElement('strong');name.textContent=p.name;const english=document.createElement('span');english.textContent=p.en;text.append(num,name,english);
    tile.append(thumb,text);tile.addEventListener('click',()=>{selected=p;renderDex();});return tile;
  }
  function renderDex(){
    const q=$('dex-search').value.trim().toLocaleLowerCase(), type=$('dex-type').value;
    const matches=entries.filter(p=>(!q || `${p.name} ${p.en.toLowerCase()} ${p.id} ${String(p.id).padStart(3,'0')}`.includes(q))&&(type==='all'||p.types.includes(type)));
    const list=$('dex-list');list.textContent='';for(const p of matches)list.append(createDexTile(p));
    if(!matches.length){const empty=document.createElement('p');empty.className='dex-empty';empty.textContent='找不到符合條件的寶可夢。請試試其他名稱或屬性。';list.append(empty);}
    $('dex-count').textContent=`顯示 ${matches.length} / ${entries.length} 隻精選寶可夢`;
    $('detail-number').textContent='NO. '+String(selected.id).padStart(3,'0');$('detail-name').textContent=selected.name;$('detail-en').textContent=selected.en.toUpperCase();
    const colors=$('detail-types');colors.textContent='';selected.types.forEach(t=>colors.append(badge(t)));
    $('detail-fallback').textContent=String(selected.id).padStart(3,'0');$('detail-fallback').style.setProperty('--detail-accent',typeColors[selected.types[0]]||'#69a');
    setImage($('detail-image'),$('detail-fallback'),selected.id,shiny);
    const bars=$('stat-bars');bars.textContent='';selected.stats.forEach((v,i)=>{const row=document.createElement('div');row.className='stat-row';const name=document.createElement('span');name.textContent=statNames[i];const track=document.createElement('div');track.className='stat-track';const fill=document.createElement('i');fill.style.width=`${Math.min(v/180*100,100)}%`;fill.style.backgroundColor=statColors[i];track.append(fill);const n=document.createElement('b');n.textContent=v;row.append(name,track,n);bars.append(row);});
  }
  function initDex(){
    const types=[...new Set(entries.flatMap(p=>p.types))].sort();for(const t of types){const o=document.createElement('option');o.value=t;o.textContent=typeNames[t];$('dex-type').append(o);}
    $('dex-search').addEventListener('input',renderDex);$('dex-type').addEventListener('change',renderDex);
    $('shiny-toggle').addEventListener('click',()=>{shiny=!shiny;$('shiny-toggle').setAttribute('aria-pressed',String(shiny));$('shiny-toggle').textContent=shiny?'✦ 色違外觀':'✧ 一般外觀';renderDex();});
    renderDex();
  }
  // Created for this project: a short ambient arpeggio. Manual playback only (browser autoplay rules).
  // A user-provided, properly licensed local MP3 can be set in home-config.js.
  const player={ctx:null,master:null,timer:null,audio:null,playing:false,step:0};
  function toast(message){const el=$('music-toast');el.textContent=message;el.classList.add('shown');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('shown'),2800);}
  function updateMusic(){const btn=$('music-toggle');btn.setAttribute('aria-pressed',String(player.playing));$('music-label').textContent=player.playing?'暫停 BGM':'播放 BGM';btn.setAttribute('aria-label',player.playing?'暫停背景音樂':'播放背景音樂');}
  function playTone(freq,when,duration,volume){
    const ctx=player.ctx;if(!ctx)return;
    const osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type='sine';osc.frequency.setValueAtTime(freq,when);
    filter.type='lowpass';filter.frequency.value=1100;
    gain.gain.setValueAtTime(0.0001,when);gain.gain.exponentialRampToValueAtTime(volume,when+.055);gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(filter);filter.connect(gain);gain.connect(player.master);osc.start(when);osc.stop(when+duration+.02);
  }
  function schedule(){
    const a=[261.63,329.63,392,493.88,293.66,349.23,440,523.25,246.94,329.63,369.99,493.88,220,293.66,349.23,440];
    const i=player.step++%a.length,now=player.ctx.currentTime+.02;
    playTone(a[i],now,.46,.095);if(i%4===0)playTone(a[i]/2,now,1.1,.06);
  }
  async function startMusic(){
    try{
      if(config.licensedBgmPath){
        if(!player.audio){player.audio=new Audio(config.licensedBgmPath);player.audio.loop=true;player.audio.volume=.25;player.audio.addEventListener('error',()=>toast('本機音檔不存在，請確認 home-config.js 的音樂路徑。'));}
        await player.audio.play();player.playing=true;
      }else{
        const AudioContext=window.AudioContext||window.webkitAudioContext;
        if(!AudioContext){toast('此瀏覽器不支援 Web Audio。');return;}
        if(!player.ctx){player.ctx=new AudioContext();player.master=player.ctx.createGain();player.master.gain.value=.25;player.master.connect(player.ctx.destination);}
        await player.ctx.resume();player.playing=true;schedule();player.timer=setInterval(schedule,280);
      }
      updateMusic();
    }catch(e){toast('無法播放音樂，請檢查瀏覽器的音訊權限或音檔。');}
  }
  async function stopMusic(){
    if(player.timer){clearInterval(player.timer);player.timer=null;}if(player.audio)player.audio.pause();if(player.ctx)await player.ctx.suspend();player.playing=false;updateMusic();
  }
  $('music-toggle').addEventListener('click',()=>{if(player.playing)stopMusic();else startMusic();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&player.playing)stopMusic();});
  renderModules();initDex();updateMusic();
})();
