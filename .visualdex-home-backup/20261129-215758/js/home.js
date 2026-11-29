/* Pokémon VisualDex — offline full Pokédex homepage. Data are pre-generated from PokéAPI. */
(function () {
  'use strict';
  const config = window.VisualDexHomeConfig || {modules: [], licensedBgmPath: ''};
  const $ = id => document.getElementById(id);
  const PAGE_SIZE = 24;
  const typeNames = {Normal:'一般',Fire:'火',Water:'水',Electric:'電',Grass:'草',Ice:'冰',Fighting:'格鬥',Poison:'毒',Ground:'地面',Flying:'飛行',Psychic:'超能力',Bug:'蟲',Rock:'岩石',Ghost:'幽靈',Dragon:'龍',Dark:'惡',Steel:'鋼',Fairy:'妖精'};
  const typeColors = {Normal:'#8c95a1',Fire:'#fb7b45',Water:'#4a98df',Electric:'#e3b73d',Grass:'#62ad70',Ice:'#67c8c7',Fighting:'#c56e59',Poison:'#a573b7',Ground:'#bc9864',Flying:'#8196d7',Psychic:'#d5789f',Bug:'#8ba94b',Rock:'#b28b69',Ghost:'#6d6eaa',Dragon:'#627ec2',Dark:'#6c778b',Steel:'#659da3',Fairy:'#da8dbe'};
  const statNames = ['HP','攻擊','防禦','特攻','特防','速度'];
  const statColors = ['#ef7c72','#f2ac5e','#e4c867','#67b7a4','#6da9cf','#988ad7'];
  const statIds = [1,2,3,4,5,6];
  const validTypes = Object.keys(typeNames);
  let entries = [];
  let visible = [];
  let selected = null;
  let shiny = false;
  let showForms = false;
  let page = 1;
  let loadingFailed = false;

  function renderModules() {
    const grid = $('module-grid'); grid.textContent = '';
    for (const m of config.modules || []) {
      const a = document.createElement('a'); a.href = m.href; a.className = 'module-card theme-' + (m.theme || 'blue');
      const head = document.createElement('div'); head.className = 'module-head';
      const id = document.createElement('span'); id.className = 'module-id'; id.textContent = m.id;
      const tag = document.createElement('span'); tag.className = 'module-state ' + (m.status === 'ready' ? 'live' : 'pending'); tag.textContent = m.status === 'ready' ? '可使用' : '待組員整合'; head.append(id,tag);
      const artwork = document.createElement('div'); artwork.className = 'module-art'; artwork.setAttribute('aria-hidden','true');
      const symbol = document.createElement('div'); symbol.className = 'module-symbol'; symbol.textContent = m.icon || '◈'; artwork.append(symbol);
      const en = document.createElement('small'); en.className = 'module-en'; en.textContent = m.en || '';
      const title = document.createElement('h3'); title.textContent = m.title;
      const p = document.createElement('p'); p.textContent = m.description || '';
      const keywords = document.createElement('div'); keywords.className = 'module-tags';
      for (const k of m.keywords || []) {const s = document.createElement('span'); s.textContent = k; keywords.append(s);}
      const foot = document.createElement('div'); foot.className = 'module-footer'; foot.append(document.createTextNode(m.status === 'ready' ? '進入互動分析' : '查看整合預留頁'));
      const arrow = document.createElement('span'); arrow.textContent = '↗'; foot.append(arrow);
      a.append(head,artwork,en,title,p,keywords,foot); grid.append(a);
    }
  }

  function titleCase(identifier) {
    return String(identifier || '').split('-').map(word => word ? word[0].toUpperCase() + word.slice(1) : '').join(' ');
  }

  function loadPokemonData() {
    if (!window.d3 || !window.VisualDex || !VisualDex.hasTable('pokemon') ||
        !VisualDex.hasTable('pokemon_types') || !VisualDex.hasTable('pokemon_stats') ||
        !VisualDex.hasTable('types')) {
      throw new Error('找不到 PokéAPI 資料或 D3。請確認 data/generated/pokemon-data.js、vendor/d3.min.js 已存在。');
    }
    const rows = VisualDex.table('pokemon');
    const localizedNames = new Map();
    const englishNames = new Map();
    if (VisualDex.hasTable('pokemon_species_names')) {
      for (const row of VisualDex.table('pokemon_species_names')) {
        if (Number(row.local_language_id) === 4) localizedNames.set(Number(row.pokemon_species_id), row.name);
        if (Number(row.local_language_id) === 9) englishNames.set(Number(row.pokemon_species_id), row.name);
      }
    }
    const species = new Map();
    if (VisualDex.hasTable('pokemon_species')) {
      for (const p of VisualDex.table('pokemon_species')) species.set(Number(p.id), p);
    }
    const typeIdentifiers = new Map();
    for (const t of VisualDex.table('types')) {
      const type = titleCase(t.identifier);
      if (validTypes.includes(type)) typeIdentifiers.set(Number(t.id), type);
    }
    const typesByPokemon = new Map();
    for (const row of VisualDex.table('pokemon_types')) {
      const id = Number(row.pokemon_id);
      const type = typeIdentifiers.get(Number(row.type_id));
      if (!type) continue;
      if (!typesByPokemon.has(id)) typesByPokemon.set(id, []);
      typesByPokemon.get(id).push({slot: Number(row.slot) || 1, type});
    }
    const statsByPokemon = new Map();
    for (const row of VisualDex.table('pokemon_stats')) {
      const id = Number(row.pokemon_id), index = statIds.indexOf(Number(row.stat_id));
      if (index < 0) continue;
      if (!statsByPokemon.has(id)) statsByPokemon.set(id, [null,null,null,null,null,null]);
      statsByPokemon.get(id)[index] = Number(row.base_stat);
    }
    const data = rows.map(p => {
      const id = Number(p.id), speciesId = Number(p.species_id);
      const speciesRow = species.get(speciesId);
      const defaultForm = Number(p.is_default) === 1;
      const enSpecies = englishNames.get(speciesId) || titleCase(speciesRow?.identifier || p.identifier);
      const en = defaultForm ? enSpecies : titleCase(p.identifier);
      const cn = localizedNames.get(speciesId) || enSpecies;
      const name = defaultForm ? cn : `${cn} · ${en}`;
      const types = (typesByPokemon.get(id) || []).sort((a,b) => a.slot-b.slot).map(item => item.type);
      return {id, speciesId, name, cn, en, types, stats: statsByPokemon.get(id) || [null,null,null,null,null,null], defaultForm,
        searchText: `${speciesId} ${String(speciesId).padStart(4,'0')} ${id} ${cn} ${en} ${enSpecies} ${p.identifier}`.toLocaleLowerCase()};
    }).filter(p => Number.isSafeInteger(p.id) && p.id > 0 && p.types.length);
    data.sort((a,b) => a.speciesId-b.speciesId || Number(b.defaultForm)-Number(a.defaultForm) || a.id-b.id);
    return data;
  }

  function badge(type) {
    const b = document.createElement('span'); b.className = 'type-tag';
    b.style.setProperty('--type-color', typeColors[type] || '#888'); b.textContent = typeNames[type] || type;
    return b;
  }
  function setImage(img, fallback, pokemon) {
    const path = typeof VisualDex.pokemonImagePath === 'function' ?
      VisualDex.pokemonImagePath(pokemon.id, shiny) : `assets/images/pokemon/${shiny ? 'shiny/' : ''}${pokemon.id}.png`;
    img.onload = () => {img.hidden = false; fallback.hidden = true;};
    img.onerror = () => {img.hidden = true; fallback.hidden = false;};
    img.hidden = true; fallback.hidden = false;
    img.alt = `${pokemon.name}${shiny ? '（色違）' : ''}`;
    if (path) img.src = path;
  }
  function createDexTile(p) {
    const tile = document.createElement('button'); tile.type = 'button';
    tile.className = 'dex-tile' + (selected && p.id === selected.id ? ' chosen' : '');
    tile.setAttribute('role','listitem'); tile.setAttribute('aria-label',`圖鑑編號 ${p.speciesId} ${p.name}`);
    tile.setAttribute('aria-pressed', String(Boolean(selected && p.id === selected.id)));
    const thumb = document.createElement('div'); thumb.className = 'tile-thumb';
    thumb.style.setProperty('--tile-accent',typeColors[p.types[0]] || '#6a9');
    const pic = document.createElement('img'); pic.loading = 'lazy'; pic.decoding = 'async'; pic.alt = ''; pic.hidden = true;
    const fb = document.createElement('div'); fb.className = 'tile-fallback'; fb.textContent = String(p.speciesId).padStart(4,'0');
    thumb.append(pic,fb); setImage(pic,fb,p);
    const text = document.createElement('div'); text.className = 'tile-text';
    const num = document.createElement('small'); num.textContent = '#' + String(p.speciesId).padStart(4,'0');
    const name = document.createElement('strong'); name.textContent = p.name;
    const english = document.createElement('span'); english.textContent = p.en;
    text.append(num,name,english); tile.append(thumb,text);
    tile.addEventListener('click',() => {selected = p; renderDex();});
    return tile;
  }
  function renderDetail() {
    if (!selected) {
      $('detail-number').textContent = 'NO. ---'; $('detail-name').textContent = '請選擇寶可夢';
      $('detail-en').textContent = 'POKÉMON'; $('detail-types').textContent = '';
      $('detail-image').hidden = true; $('detail-fallback').hidden = false; $('stat-bars').textContent = '';
      return;
    }
    $('detail-number').textContent = 'NO. ' + String(selected.speciesId).padStart(4,'0') + (selected.defaultForm ? '' : ` · 型態 #${selected.id}`);
    $('detail-name').textContent = selected.name; $('detail-en').textContent = selected.en.toUpperCase();
    const types = $('detail-types'); types.textContent = ''; selected.types.forEach(t => types.append(badge(t)));
    $('detail-fallback').textContent = String(selected.speciesId).padStart(4,'0');
    $('detail-fallback').style.setProperty('--detail-accent', typeColors[selected.types[0]] || '#69a');
    setImage($('detail-image'), $('detail-fallback'), selected);
    const bars = $('stat-bars'); bars.textContent = '';
    selected.stats.forEach((v,i) => {
      const row = document.createElement('div'); row.className = 'stat-row';
      const name = document.createElement('span'); name.textContent = statNames[i];
      const track = document.createElement('div'); track.className = 'stat-track';
      const fill = document.createElement('i'); fill.style.width = v === null ? '0%' : `${Math.min(Math.max(v,0)/180*100,100)}%`;
      fill.style.backgroundColor = statColors[i]; track.append(fill);
      const n = document.createElement('b'); n.textContent = v === null ? '—' : String(v);
      row.append(name,track,n); bars.append(row);
    });
  }
  function renderDex() {
    if (loadingFailed) return;
    const q = $('dex-search').value.trim().toLocaleLowerCase().replace(/^#/, '');
    const type = $('dex-type').value;
    visible = entries.filter(p => (showForms || p.defaultForm) && (!q || p.searchText.includes(q)) && (type === 'all' || p.types.includes(type)));
    const pages = Math.max(1,Math.ceil(visible.length/PAGE_SIZE));
    page = Math.max(1,Math.min(page,pages));
    const pageItems = visible.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
    const list = $('dex-list'); list.textContent = '';
    for (const p of pageItems) list.append(createDexTile(p));
    if (!visible.length) {
      const empty = document.createElement('p'); empty.className = 'dex-empty';
      empty.textContent = '找不到符合條件的寶可夢。請試試其他名稱、編號或屬性。'; list.append(empty);
    }
    const total = entries.filter(p => showForms || p.defaultForm).length;
    $('dex-count').textContent = `符合 ${visible.length.toLocaleString()} / ${total.toLocaleString()} 筆 · 每頁最多 ${PAGE_SIZE} 筆`;
    $('dex-page-info').textContent = `第 ${page} / ${pages} 頁`;
    $('dex-prev').disabled = page <= 1; $('dex-next').disabled = page >= pages;
    renderDetail();
  }
  function initDex() {
    try {
      entries = loadPokemonData();
      if (!entries.length) throw new Error('寶可夢資料表沒有可使用的資料。');
      selected = entries.find(p => p.id === 25) || entries.find(p => p.defaultForm) || entries[0];
      const types = [...new Set(entries.flatMap(p => p.types))].sort((a,b) => validTypes.indexOf(a)-validTypes.indexOf(b));
      for (const type of types) {
        const o = document.createElement('option'); o.value = type; o.textContent = typeNames[type] || type; $('dex-type').append(o);
      }
      const defaults = entries.filter(p => p.defaultForm).length;
      $('dex-data-status').textContent = `已載入 ${defaults.toLocaleString()} 隻寶可夢（${entries.length.toLocaleString()} 個資料列／型態）；資料為本機 PokéAPI 快照。`;
      $('dex-data-status').classList.remove('error');
    } catch (err) {
      loadingFailed = true;
      $('dex-data-status').textContent = `圖鑑無法載入：${err.message}`;
      $('dex-data-status').classList.add('error');
      $('dex-count').textContent = '請先確認 PokéAPI 初始化檔案已存在。';
      $('dex-list').textContent = '';
      const info = document.createElement('p'); info.className = 'dex-empty';
      info.textContent = '在專案根目錄執行 python scripts/setup.py，確認 data/generated/pokemon-data.js 已產生，並重新整理網頁。';
      $('dex-list').append(info); renderDetail();
    }
    $('dex-search').addEventListener('input',() => {page = 1; renderDex();});
    $('dex-type').addEventListener('change',() => {page = 1; renderDex();});
    $('dex-forms').addEventListener('change',e => {showForms = e.target.checked; page = 1; renderDex();});
    $('dex-prev').addEventListener('click',() => {page--; renderDex();});
    $('dex-next').addEventListener('click',() => {page++; renderDex();});
    $('shiny-toggle').addEventListener('click',() => {
      shiny = !shiny; $('shiny-toggle').setAttribute('aria-pressed',String(shiny));
      $('shiny-toggle').textContent = shiny ? '✦ 色違外觀' : '✧ 一般外觀'; renderDex();
    });
    if (!loadingFailed) renderDex();
  }

  // BGM: automatically attempt playback, but audible autoplay is frequently blocked by browsers.
  // In that case the unobtrusive consent bar offers one-click playback. No bypass of browser restrictions.
  const player = {ctx:null, master:null, timer:null, audio:null, playing:false, step:0};
  function toast(message) {
    const el = $('music-toast'); el.textContent = message; el.classList.add('shown');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('shown'), 2800);
  }
  function showUnlock() { $('music-unlock').hidden = false; }
  function hideUnlock() { $('music-unlock').hidden = true; }
  function updateMusic() {
    const btn = $('music-toggle'); btn.setAttribute('aria-pressed',String(player.playing));
    $('music-label').textContent = player.playing ? '暫停 BGM' : '播放 BGM';
    btn.setAttribute('aria-label',player.playing ? '暫停背景音樂' : '播放背景音樂');
  }
  function playTone(freq,when,duration,volume) {
    const ctx = player.ctx; if (!ctx) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain(), filter = ctx.createBiquadFilter();
    osc.type = 'sine'; osc.frequency.setValueAtTime(freq,when); filter.type = 'lowpass'; filter.frequency.value = 1100;
    gain.gain.setValueAtTime(.0001,when); gain.gain.exponentialRampToValueAtTime(volume,when+.055);
    gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(filter); filter.connect(gain); gain.connect(player.master); osc.start(when); osc.stop(when+duration+.02);
  }
  function schedule() {
    const a = [261.63,329.63,392,493.88,293.66,349.23,440,523.25,246.94,329.63,369.99,493.88,220,293.66,349.23,440];
    const i = player.step++%a.length, now = player.ctx.currentTime+.02;
    playTone(a[i],now,.46,.095); if (i%4 === 0) playTone(a[i]/2,now,1.1,.06);
  }
  async function startMusic(automatic = false) {
    if (player.playing) return;
    try {
      if (config.licensedBgmPath && String(config.licensedBgmPath).trim()) {
        if (!player.audio) {
          player.audio = new Audio(config.licensedBgmPath);
          player.audio.loop = true;
          player.audio.volume = .25;
          player.audio.addEventListener('error',() => toast('音樂檔載入失敗，請檢查 js/home-config.js 的路徑。'));
        }
        await player.audio.play();
      } else {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) throw new Error('瀏覽器不支援 Web Audio');
        if (!player.ctx) {
          player.ctx = new AudioContext(); player.master = player.ctx.createGain();
          player.master.gain.value = .25; player.master.connect(player.ctx.destination);
        }
        if (player.ctx.state !== 'running') {
          const resume = player.ctx.resume();
          if (automatic) {
            await Promise.race([resume, new Promise((_,reject) => setTimeout(() => reject(new Error('autoplay-blocked')),500))]);
          } else await resume;
        }
        if (player.ctx.state !== 'running') throw new Error('autoplay-blocked');
        if (!player.timer) {schedule(); player.timer = setInterval(schedule,280);}
      }
      player.playing = true; hideUnlock(); updateMusic();
    } catch (err) {
      player.playing = false; updateMusic();
      if (automatic) showUnlock();
      else toast('尚未播放成功。請確認音訊權限及音檔位置。');
    }
  }
  async function stopMusic() {
    if (player.timer) {clearInterval(player.timer); player.timer = null;}
    if (player.audio) player.audio.pause();
    if (player.ctx && player.ctx.state === 'running') await player.ctx.suspend();
    player.playing = false; updateMusic();
  }
  $('music-toggle').addEventListener('click',() => {if (player.playing) stopMusic(); else startMusic(false);});
  $('music-unlock-button').addEventListener('click',() => startMusic(false));
  $('music-unlock-dismiss').addEventListener('click',hideUnlock);
  document.addEventListener('visibilitychange',() => {if (document.hidden && player.playing) stopMusic();});

  renderModules(); initDex(); updateMusic();
  if (config.autoplayBgm !== false) setTimeout(() => startMusic(true), 0);
})();
