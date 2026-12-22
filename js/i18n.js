/* Pokémon VisualDex – local, shared Traditional Chinese / English UI layer.
 * Works offline and with D3-generated labels, legends, tables and tooltips.
 * Keeps analysis IDs, select values, source datasets and calculations intact.
 */
(function () {
  'use strict';
  if (window.VisualDexI18n) return;

  var STORE_KEY = 'visualdex.language.v1';
  const originalTitle = document.title;
  var current = 'zh';
  try { current = localStorage.getItem(STORE_KEY) === 'en' ? 'en' : 'zh'; } catch (_) {}
  if (location.protocol === 'file:') {
    const lang = new URLSearchParams(location.search).get('vdlang');
    if (lang === 'en' || lang === 'zh') current = lang;
  }
  var observer = null;
  var textRecords = new WeakMap();
  var attributeRecords = new WeakMap();
  var skipParents = /^(SCRIPT|STYLE|NOSCRIPT|PRE|CODE|TEXTAREA)$/i;
  var hasChinese = /[\u3400-\u9fff]/;
  var named = new Map();
  var termLookup = new Map();

  var namePattern = null;


  // Original wording is deliberately kept in the module files; this dictionary
  // translates the rendered interface without affecting computational inputs.
  var PAIRS = [
    // Shared navigation, site introduction and common controls.
    ['首頁','Home'],['所有模組','All modules'],['分析功能','Analysis modules'],['全國圖鑑','National Pokédex'],['關於專題','About'],['主要導覽','Main navigation'],['VisualDex 首頁','VisualDex home'],['平台功能概覽','Platform overview'],
    ['不只是圖鑑，','More than a Pokédex,'],['更是你的','it is your '],['寶可夢分析室。','Pokémon analytics lab.'],
    ['從能力定位、隊伍屬性互補，到蛋招式遺傳與攜帶物策略。透過互動圖表，探索資料背後的戰術與選擇。','From battle roles and team synergy to egg-move inheritance and held-item strategy. Explore trade-offs through interactive charts.'],
    ['探索分析工具','Explore analysis tools'],['開啟全國圖鑑','Open the Pokédex'],['本機離線使用','Works offline'],['互動視覺分析','Interactive visual analytics'],['四大主題入口','Four analysis modules'],
    ['分析主題','Analysis topics'],['寶可夢屬性','Pokémon types'],['互動式資料視覺化','Interactive visualizations'],['離線設計','Offline design'],
    ['選擇你的','Choose your '],['分析任務','analysis task'],['四位組員各自開發的專題模組，由這裡統一進入。分析不只是查詢數據，更是探索不同決策帶來的差異。','Enter four student-developed modules here. Explore how different decisions change the results, rather than simply looking up facts.'],
    ['AC1、AC3、AC5 目前是可開啟的整合預留頁；組員完成後，在 js/home-config.js 更新連結即可。AC9 已有可互動原型。','The module links lead to the available pages; their integration status depends on the latest version of the project.'],
    ['先從','Start by '],['認識寶可夢','exploring Pokémon'],['開始',''],['搜尋全部本機 PokéAPI 寶可夢、查看屬性與六項種族值，並自由切換普通／色違外觀。','Search locally stored PokéAPI data, examine types and six base stats, and switch between normal and shiny artwork.'],
    ['搜尋寶可夢名稱 / 英文 / 編號…','Search by Pokémon name or number…'],['搜尋寶可夢','Search Pokémon'],['篩選屬性','Filter by type'],['全部屬性','All types'],['正在載入本機 PokéAPI 資料…','Loading local PokéAPI data…'],['資料載入中…','Loading data…'],
    ['同時顯示特殊型態（Mega／地區型態等）','Show alternate forms (Mega, regional forms, etc.)'],['上一頁','Previous'],['下一頁','Next'],['✧ 一般外觀','✧ Normal artwork'],['✦ 色違外觀','✦ Shiny artwork'],['請選擇寶可夢','Select a Pokémon'],['六項種族值','Six base stats'],
    ['資料來自本機 PokéAPI 快照，涵蓋跨世代寶可夢；不代表僅第八世代可用。立繪以本機 PNG 為主，缺圖的型態將顯示占位圖。','Data comes from a local PokéAPI snapshot across generations; this does not imply Gen 8 legality. Artwork is loaded from local PNG files; missing artwork uses a placeholder.'],
    ['從資料到','From data to '],['洞察','insights'],['把 Pokémon 對戰與培育問題轉化成具體的互動分析流程。','Turn Pokémon battle and breeding questions into an interactive analysis workflow.'],
    ['選擇資料','Choose data'],['設定情境','Set the scenario'],['探索視圖','Explore views'],['比較決策','Compare decisions'],
    ['挑選寶可夢、隊伍、招式或攜帶物，建立分析起點。','Select Pokémon, teams, moves or items to establish the starting point.'],['依任務調整目標、條件與版本，觀察不同假設。','Adjust targets, conditions and versions to examine different assumptions.'],['透過熱力圖、散點圖、長條圖等交互探索。','Explore interactively with heatmaps, scatterplots and bar charts.'],['理解風險、弱點與改善方案，形成有根據的洞察。','Understand risks, weaknesses and improvements to reach evidence-based insights.'],
    ['所有程式、圖表套件、資料與圖片可儲存在本機。無需後端 API；開啟 index.html 即可進入。','Code, chart libraries, data and images can be stored locally. No backend API is required; open index.html to begin.'],['查看整合說明','Read integration guide'],['非官方粉絲課程作品','Unofficial student fan project'],['Pokémon 名稱、角色及相關圖像版權屬其權利人所有。','Pokémon names, characters and images belong to their respective rights holders.'],
    ['播放 BGM','Play BGM'],['暫停 BGM','Pause BGM'],['播放背景音樂','Play background music'],['暫停背景音樂','Pause background music'],['瀏覽器阻擋了自動播放音樂。','Your browser blocked automatic audio playback.'],['點一下開啟 BGM','Click to enable BGM'],['關閉音樂提示','Dismiss music notice'],
    ['可使用','Available'],['待組員整合','Pending integration'],['進入互動分析','Open interactive analysis'],['查看整合預留頁','Open placeholder page'],['載入分析模組中…','Loading modules…'],
    ['戰鬥定位與能力分析','Battle Roles and Stat Analysis'],['隊伍屬性互補與弱點分析','Team Type Synergy and Weakness Analysis'],['蛋招式遺傳路徑分析','Egg-Move Inheritance Path Analysis'],['戰鬥情形分析','Battle Scenario Analysis'],
    ['比較種族值與能力分布，探索不同寶可夢的戰鬥定位與培育方向。','Compare base stats and stat distributions to explore battle roles and training directions.'],
    ['組建最多六隻寶可夢的隊伍，找出共同弱點、抗性與替換改善方案。','Build a team of up to six Pokémon and explore shared weaknesses, resistances and replacement options.'],
    ['追蹤指定蛋招式的可能來源與合法遺傳路徑，探索繁殖網路。','Trace possible sources and verified inheritance paths for a target egg move.'],
    ['設定雙方能力、招式與戰場條件，透過傷害區間、HP 門檻、道具及能力階級探索單回合戰術。','Configure combatants, moves and field conditions to explore one-turn damage, HP thresholds, items and stat stages.'],
    ['種族值','Base stats'],['定位比較','Role comparison'],['能力視覺化','Stat visualization'],['隊伍組建','Team building'],['克制熱力圖','Matchup heatmap'],['蛋群','Egg group'],['遺傳路徑','Inheritance paths'],['關係網路','Relationship network'],['傷害區間','Damage range'],['HP 門檻','HP threshold'],['階級敏感度','Stat-stage sensitivity'],
    ['一般','Normal'],['火','Fire'],['水','Water'],['電','Electric'],['草','Grass'],['冰','Ice'],['格鬥','Fighting'],['毒','Poison'],['地面','Ground'],['飛行','Flying'],['超能力','Psychic'],['蟲','Bug'],['岩石','Rock'],['幽靈','Ghost'],['龍','Dragon'],['惡','Dark'],['鋼','Steel'],['妖精','Fairy'],
    ['攻擊','Attack'],['防禦','Defense'],['特攻','Sp. Atk'],['特防','Sp. Def'],['速度','Speed'],['總和','Total'],['生命值','HP'],['無','None'],['全部','All'],['清除','Clear'],['取消','Cancel'],['關閉','Close'],['重設','Reset'],['資料來源','Data sources'],['選擇','Select'],['比較','Compare'],['預覽','Preview'],
    // AC1.
    ['AC1 定位分析','AC1 Role Analysis'],['戰鬥定位與','Battle Roles & '],['能力分析','Stat Analysis'],
    ['依種族值算出每隻寶可夢的戰鬥定位。先用上方條件縮小範圍，在散佈圖或平行座標中找出候選，點選最多 3 隻加入下方比較。','Explore estimated battle roles from base stats. Filter Pokémon, inspect scatterplots or parallel coordinates, and select up to three candidates to compare.'],
    ['篩選條件','Filters'],['↺ 重設全部條件','↺ Reset all filters'],['搜尋（中文／英文／編號）','Search (Chinese / English / number)'],['例如：卡、皮卡丘、garchomp、25','e.g., Pikachu, Garchomp, 25'],['屬性','Type'],['世代','Generation'],['全部世代','All generations'],['傳說／幻之寶可夢','Legendary / Mythical Pokémon'],['排除傳說與幻之','Exclude Legendary / Mythical'],['只看傳說與幻之','Legendary / Mythical only'],['只看最終進化型','Final evolutions only'],['戰鬥定位','Battle role'],['戰鬥定位怎麼算？','How is the battle role calculated?'],
    ['以所有寶可夢（預設型態）為母體，先算出四個分數：物理＝攻擊、特殊＝特攻、防禦＝HP、防禦、特防的平均、高速＝速度。每個分數再標準化（z-score），取最高者為該寶可夢的定位。標準化讓「三項平均」和「單一項目」可以公平比較。','Four scores are computed across default forms: physical = Attack, special = Sp. Atk, defense = mean of HP, Defense and Sp. Def, and speed = Speed. Scores are standardized (z-scores), and the highest score determines the estimated role. This is a heuristic, not a battle-validity guarantee.'],
    ['能力分布散佈圖','Stat Distribution Scatterplot'],['X 軸','X axis'],['Y 軸','Y axis'],['顏色代表定位。滑過看數值，點一下加入比較。平行座標框選後，範圍外的點會變淡。','Color encodes role. Hover for values and click to compare. Brushing in parallel coordinates fades points outside the selected range.'],
    ['六項能力平行座標','Parallel Coordinates of Six Stats'],['清除框選','Clear brushing'],['每條線是一隻寶可夢。在任一條軸上拖曳可框選範圍，多條軸的框選會同時成立。','Each line represents one Pokémon. Drag along an axis to brush a range; brushes on multiple axes are combined.'],
    ['候選比較','Candidate Comparison'],['能力雷達圖','Stat Radar Chart'],['種族值長條圖','Base-Stat Bar Chart'],['物理輸出','Physical attacker'],['特殊輸出','Special attacker'],['防禦型','Defensive'],['高速型','Fast'],['種族值總和','Base-stat total'],['第一世代','Generation 1'],['第二世代','Generation 2'],['第三世代','Generation 3'],['第四世代','Generation 4'],['第五世代','Generation 5'],['第六世代','Generation 6'],['第七世代','Generation 7'],['第八世代','Generation 8'],['第九世代','Generation 9'],
    ['點選散佈圖的點或平行座標的線，最多可加入 3 隻寶可夢比較。再點一次即可移除。','Click a scatterplot point or parallel-coordinate line to compare up to three Pokémon. Click again to remove.'],['種族值數值（長度比雷達圖的面積更容易精確比較）','Base-stat values (bar length supports more precise comparison than radar area).'],['寶可夢能力散佈圖，顏色代表戰鬥定位','Pokémon stat scatterplot; colors represent roles'],['六項種族值平行座標圖','Parallel coordinates of six base stats'],['種族值數值比較','Base-stat value comparison'],['能力雷達圖','Stat radar chart'],['找不到本機資料包。請在專案根目錄執行：py scripts/setup.py','Local dataset not found. Run py scripts/setup.py in the project root.'],
    // AC3.
    ['AC3 隊伍分析','AC3 Team Analysis'],['隊伍屬性互補','Team Type Synergy'],['與弱點分析','and Weakness Analysis'],
    ['組一支最多六隻的隊伍，看整隊被哪些屬性打穿、哪些屬性沒人抵抗，再試著換掉一隻，比較換之前和換之後的差別。','Build a team of up to six Pokémon, identify concentrated weaknesses and missing resistances, then preview how replacing one member changes the team.'],
    ['先找共同弱點，再試替換。','Find shared weaknesses, then try replacements.'],['① 加入隊員 → ② 看熱圖與弱點總表 → ③ 點屬性或隊員看細節 → ④ 用「替換建議」預覽改善效果。','① Add members → ② Inspect heatmap and weakness summary → ③ Select a type or member → ④ Preview replacements.'],
    ['正在載入資料…','Loading data…'],['組建隊伍','Build Your Team'],['載入範例隊伍','Load sample team'],['清空隊伍','Clear team'],['搜尋寶可夢（中文／英文／圖鑑編號）','Search Pokémon (Chinese / English / Pokédex number)'],['例如：暴鯉龍、garchomp、445','e.g., Gyarados, Garchomp, 445'],['第一個空位','First empty slot'],['加入到：','Add to:'],
    ['整隊弱點與打點','Team Weaknesses and Coverage'],['點熱圖的欄（屬性）或列（隊員），其他圖會一起標示。','Click a heatmap column (type) or row (member) to highlight the same selection in the other views.'],
    ['弱點熱圖：每隻隊員被各屬性攻擊的倍率','Weakness Heatmap: Damage Multipliers by Team Member and Attacking Type'],
    ['一列是一隻隊員，一欄是一種攻擊屬性。紅色代表會受到較多傷害，藍色代表抵抗，空白是普通（1×）。往下看一整欄，紅色越多代表這個屬性越能打穿整隊。','Each row is a team member and each column an attacking type. Red indicates higher damage, blue resistance, and gray normal damage (1×). Columns with many red cells indicate concentrated weaknesses.'],
    ['全隊弱點總表','Team Weakness Summary'],['屬性順序','Type order'],['依危險程度','Sort by risk'],
    ['每一格代表一隻隊員：往上是「怕」的隊員，往下是「抗或免疫」的隊員。超過虛線（3 隻怕）就標為危險屬性。','Each cell represents a member: above zero indicates weakness and below zero resistance or immunity. Three or more weak members mark a dangerous type.'],
    ['本系攻擊打點','Same-Type Offensive Coverage'],
    ['假設每隻隊員只用自己屬性的招式（本系招式），有幾隻能對該屬性的對手打出 2 倍以上傷害。「✕」表示整隊都打不出效果絕佳。','Assuming Pokémon use only moves matching their own types, this shows how many teammates can hit each defending type super effectively. ✕ means no super-effective same-type coverage.'],
    ['替換建議','Replacement Suggestions'],['要替換（或新增）的位置','Slot to replace (or add)'],['排除傳說／幻之寶可夢','Exclude Legendary / Mythical Pokémon'],
    ['系統把所有《劍／盾》可用的寶可夢依「屬性組合」分組，逐一試著放進這個位置，計算整隊曝險分數會下降多少（越往左越好）。滑鼠移到長條上可預覽，熱圖和弱點總表會暫時換成替換後的樣子；點一下會列出這個屬性組合的寶可夢讓你選。','Sword/Shield Pokémon are grouped by type combinations. Each group is tested as a replacement and ranked by changes in team exposure. Hover to preview its effects on linked views; click to choose a member from that combination.'],
    ['計算方式與限制','Calculation and Limitations'],['曝險分數：','Exposure score:'],['危險屬性：','Dangerous types:'],['無人抵抗：','Unresisted types:'],['資料：','Data:'],['尚未考慮：','Not modeled:'],
    ['對每種攻擊屬性，把隊員的倍率換成分數再加總（4× = +2、2× = +1、1× = 0、½ = −1、¼ 或免疫 = −2），只計入加總大於 0 的屬性。分數越高代表整隊越容易被某些屬性集中打穿。','For each attacking type, member multipliers are assigned scores (4× = +2, 2× = +1, 1× = 0, ½ = −1, ¼× or immune = −2). Only positive totals contribute to exposure. Higher values indicate concentrated type weaknesses under this heuristic.'],
    ['有 3 隻以上隊員怕的屬性。','Attacking types that threaten at least three members.'],['沒有任何一隻隊員抗或免疫的屬性。','Attacking types resisted or ignored by none of the team members.'],
    ['PokéAPI 本機快照，以《劍／盾》可學習招式的寶可夢為名單（含 DLC 與地區型態）；屬性相剋表為第八世代版本。','Local PokéAPI snapshot; the Sword/Shield roster follows move-learnset availability, including DLC and regional forms. Type effectiveness uses Generation 8 rules.'],
    ['特性（例如飄浮免疫地面）、極巨化等特殊機制、實際招式配置（屬 AC2）、種族值與速度。打點只看本系屬性，不代表實際招式。','Abilities (e.g. Levitate), Dynamax, actual movesets, base stats and speed are not modeled here. Coverage uses types, not selected moves.'],
    ['曝險分數','Exposure score'],['危險屬性','Dangerous types'],['無人抵抗','Unresisted types'],['本系打點','Same-type coverage'],['越低越好。各屬性「怕」減「抗」的加總（見下方說明）','Lower is better; sum of weakness minus resistance scores across types.'],['有 3 隻以上隊員怕的攻擊屬性數','Number of types threatening 3+ members'],['沒有任何隊員抗或免疫的攻擊屬性數','Number of unresisted attacking types'],['能用本系招式打出 2 倍的防守屬性數','Number of defending types hit 2× by a team member’s own type'],
    ['空位','Empty slot'],['用左邊搜尋加入','Search on the left to add'],['⇄ 換','⇄ Replace'],['移出隊伍','Remove from team'],['替換這隻','Replace this member'],['目前標示','Currently highlighted'],['預覽替換','Preview replacement'],['怕 ↑','Weak ↑'],['抗 ↓','Resist ↓'],['危險線：3 隻','Danger line: 3 members'],['攻擊屬性 →','Attacking type →'],['能剋制的隊員數 · 下方為防守屬性','Members with super-effective coverage · defending types below'],['替換建議排名','Replacement ranking'],['← 曝險下降（變好）','← Lower exposure (better)'],['曝險上升（變差）→','Higher exposure (worse) →'],['替換後：危險屬性 · 本系打點 · 代表寶可夢','After replacement: dangerous types · coverage · examples'],
    ['先加入至少一隻隊員，才能計算替換建議。','Add at least one team member to calculate replacements.'],['沒有符合篩選條件的候選。','No candidates match the filters.'],['找不到（只列出《劍／盾》可用的寶可夢）','No results (Sword/Shield Pokémon only)'],
    // AC9.
    ['所有模組','All modules'],['戰鬥情形分析','Battle Scenario Analysis'],['設定雙方能力、招式與戰場條件，研究同一個關鍵回合中，什麼因素改變傷害與存活。','Configure combatants, moves and field conditions to investigate what affects damage and survival in a crucial turn.'],
    ['↺ 重設情境','↺ Reset scenario'],['瀏覽器需要一次操作才能播放音樂。','Your browser requires a click to enable audio.'],['播放','Play'],['Smogon Gen 8 傷害計算器 · 離線','Smogon Gen 8 damage calculator · Offline'],['建立攻守情境','Set Attacker and Defender'],['設定攻擊方向','Attack direction'],['我方攻擊 →','My side attacks →'],['← 對方攻擊','← Opponent attacks'],['戰場與持續效果','Field and Ongoing Effects'],['共用場地；牆、接棒與順風分別設定於兩位寶可夢','The field is shared; screens, Baton Pass and Tailwind are configured per Pokémon.'],['天氣','Weather'],['場地','Terrain'],['單回合戰術分析','Single-Turn Tactical Analysis'],['圖表動畫','Chart animations'],
    ['傷害條與熱圖顯示成功命中後的原始傷害。回合擊倒率另外計入命中、氣勢披帶、結實與支援的回合末回復。每回合重複同一招式，守方不反擊，場地及其他設定維持固定。','Damage bars and the heatmap show raw damage given a hit. Turn-based knockout probability also accounts for accuracy, Focus Sash, Sturdy and supported end-of-turn recovery. The same move is repeated; the defender does not retaliate, and other conditions remain fixed.'],
    ['傷害區間與剩餘 HP','Damage Range and Remaining HP'],['3 種傷害情形','Three damage outcomes'],['比較最低、平均及最高傷害後的剩餘血量；平均列以平均傷害試算。點擊任一列可將防守方 HP 設為該傷害門檻。','Compare HP after minimum, average and maximum damage. Click a row to set defender HP to that threshold. The average row is an illustrative calculation.'],
    ['連續回合擊倒率','Multi-Turn Knockout Probability'],['模擬回合','Simulation turns'],['有效命中率 %','Effective accuracy %'],['自動','Automatic'],
    ['攜帶物戰術比較','Held Item Strategy Comparison'],['額外比較道具','Additional item for comparison'],['固定招式、雙方及場地，色條為傷害範圍。點選任一道具直接套用到攻擊方。','Moves, combatants and field conditions stay fixed. Each bar shows a damage range; click an item to equip it on the attacking side.'],
    ['能力階級敏感度熱圖','Stat-Stage Sensitivity Heatmap'],['階級 × 階級','Stage × stage'],['比較攻擊方與防守方的能力階級，接棒階級保持不變。點任一格套用情境。','Compare attacker and defender stat stages with Baton Pass stages held fixed. Click a cell to apply its configuration.'],
    ['資料來源與模型限制','Data Sources and Model Limitations'],
    ['使用本機 @smogon/calc 0.12.0（第八世代）計算傷害，PokéAPI 劍盾快照提供可選物種、招式與中文名稱。能力階級為本回合設定與接棒設定相加後限制在 −6 至 +6。技能與道具的合法性、條件式特性觸發、出招優先度、極巨化、狀態變化、連續回合與命中判定不在本頁的完整模擬範圍內；特殊招式可能需要其他條件。','Local @smogon/calc 0.12.0 is used for Gen 8 damage, with a PokéAPI Sword/Shield snapshot for selectable Pokémon, moves and names. Current and Baton Pass stat stages are combined and capped at −6 to +6. The page does not fully simulate move/item legality, all ability triggers, priority, Dynamax, status changes, turn-by-turn battles or accuracy mechanics. Some moves need additional inputs.'],
    ['AC9 詳細說明','AC9 documentation'],['教學用單回合分析','Educational single-turn analysis'],
    ['攻擊方','Attacker'],['防守方','Defender'],['我方','My side'],['對方','Opponent'],['搜尋寶可夢','Search Pokémon'],['中文 / 英文 / 編號','Chinese / English / number'],['寶可夢','Pokémon'],['目前 HP','Current HP'],['特性（被動）','Ability (passive)'],['攜帶物','Held item'],['使用招式','Selected move'],['命中段數','Hit count'],['目前特性效果','Current ability effect'],['目前攜帶道具效果','Current item effect'],['當前能力（IV、EV、性格、階級修正；不含道具、特性）','Current stats (IVs, EVs, nature and stat stages; excludes item and ability)'],
    ['進階配置：IV / EV、性格、能力增幅、接棒與持續效果','Advanced: IV / EV, nature, boosts, Baton Pass and ongoing effects'],['等級','Level'],['性格','Nature'],['異常狀態','Status condition'],['正常','Healthy'],['灼傷','Burn'],['麻痺','Paralysis'],['中毒','Poisoned'],['劇毒','Badly poisoned'],['睡眠','Asleep'],['冰凍','Frozen'],['自身階級','Own stages'],['接棒階級','Passed stages'],['原始值','Raw value'],
    ['條件式特性啟動','Enable conditional ability'],['命中要害','Critical hit'],['反射壁','Reflect'],['光牆','Light Screen'],['極光幕','Aurora Veil'],['順風','Tailwind'],['守住','Protect'],['充電','Charge'],['無天氣','No weather'],['大晴天','Harsh sunlight'],['下雨','Rain'],['沙暴','Sandstorm'],['冰雹','Hail'],['無場地','No terrain'],['電氣場地','Electric Terrain'],['青草場地','Grassy Terrain'],['薄霧場地','Misty Terrain'],['精神場地','Psychic Terrain'],
    ['防守方目前 HP','Defender current HP'],['最低傷害','Minimum damage'],['平均傷害','Average damage'],['最高傷害','Maximum damage'],['攻擊後剩餘 HP','HP remaining after attack'],['本次扣除 HP','HP lost from attack'],['原已損失 HP','Previously lost HP'],['有效命中率','Effective accuracy'],['回合內擊倒','KO within turns'],['平均剩餘','Average HP remaining'],['含倒下','including fainted'],['守方每回合可回復','Defender recovery per turn'],['回合數','Turn count'],['我方攻擊','My side attacks'],['對方攻擊','Opponent attacks'],
    ['自動 / 單次','Auto / Single'],['引擎預設','Calculator default'],['多段','Multi-hit'],['等級提升','Level up'],['蛋招式','Egg move'],['教學','Tutor'],['招式機','TM/TR'],['進化前','Pre-evolution'],['不攜帶','No item'],['額外比較道具搜尋','Search additional items'],['輸入中文／英文名稱','Search Chinese or English item names'],
    // AC5 static text, glossary, legends and analysis operations.
    ['寶可夢蛋招式遺傳視覺分析 · Gen 8《寶可夢 劍／盾》','Pokémon Egg-Move Inheritance Visual Analytics · Gen 8 Sword/Shield'],
    ['主要分析視圖','Main analysis views'],['目前選取條件','Current selections'],['蛋群分布與重疊分析','Egg-Group Distribution and Overlap'],['招式來源分析','Move Source Analysis'],['遺傳路徑比較','Inheritance Path Comparison'],
    ['找出物種數多的蛋群，以及同時屬於兩個蛋群、能在蛋群之間傳遞招式的寶可夢。點擊對角線格子或長條選取單一蛋群，點擊其他格子選取兩個蛋群的交集；再點一次取消。矩陣數字一律是全資料集統計，選取只改變強調方式。','Explore large egg groups and dual-group Pokémon that can bridge move inheritance. Select a diagonal cell or bar to focus on one egg group, or another cell to focus on an intersection. Click again to clear. Matrix counts reflect the full dataset; selection only changes highlighting.'],
    ['目標寶可夢','Target Pokémon'],['目標蛋招式','Target egg move'],['查看相關來源 →','View relevant sources →'],['比較符合路線 →','Compare matching paths →'],['蛋群重疊矩陣','Egg-Group Overlap Matrix'],['格值：同時屬於兩蛋群的物種數；對角線：該蛋群總數','Cell = species in both egg groups; diagonal = total group species'],
    ['標示的蛋群（預設為目標寶可夢的蛋群）','Highlighted egg groups (default: target’s groups)'],['該蛋群的整列與整欄','The group’s full row and column'],['選取的格子（單一蛋群為對角線格，交集為 A×B 格）','Selected cell (diagonal for one group, A×B for overlap)'],['各蛋群物種數','Species per Egg Group'],['依總數排序','Sorted by total'],['特殊蛋群（＊）','Special egg groups (*)'],
    ['百變怪：可與多數寶可夢配對，但不會傳遞招式。','Ditto: can breed with many Pokémon, but does not pass down egg moves as a father.'],['未發現：無法繁殖（多為傳說與寶寶寶可夢）。','Undiscovered: cannot breed (often Legendary or baby Pokémon).'],['搜尋寶可夢…','Search Pokémon…'],['僅雙蛋群','Dual egg groups only'],['點擊任一列可設為目標寶可夢','Click any row to set target Pokémon'],
    ['列出目標寶可夢的蛋招式，以及已驗證能把招式合法傳給目標的寶可夢（含中繼路線）。符號表示學習方式（藍點＝等級提升、橘菱形＝蛋招式遺傳）。點擊寶可夢名稱或格子設為招式來源，視圖 3 會只比較經過該來源的路線；視圖 1 選取的蛋群會強調經過該蛋群的來源。','List the target’s egg moves and verified legal donors, including intermediate paths. Marks encode learning methods (blue dot: level-up; orange diamond: inheritance). Select a Pokémon or cell as the move source to filter View 3; View 1 egg-group selection highlights related sources.'],
    ['搜尋招式','Search moves'],['搜尋寶可夢','Search Pokémon'],['蛋群','Egg group'],['招式屬性','Move type'],['招式分類','Move category'],['學習方式','Learning method'],['僅顯示已驗證的合法來源','Verified legal sources only'],['清除篩選','Clear filters'],['目標的蛋招式','Target egg move'],['目前的候選來源','Current candidate sources'],
    ['比較讓目標寶可夢學會指定蛋招式的合法繁殖路徑（依頂部的蛋群與招式來源條件篩選）。勾選要納入比較的成本，長條越短的路徑排在越前面。','Compare legal breeding routes that teach a target egg move. Routes are filtered using the selected egg groups and sources. Choose which cost dimensions to consider; shorter bars indicate lower normalized cost.'],
    ['已擁有的寶可夢','Owned Pokémon'],['＋ 新增','＋ Add'],['路徑顯示','Path display'],['所有合法路徑','All legal paths'],['僅最短路徑','Shortest paths only'],['排序','Sort'],['相對成本總長度','Total relative cost'],['繁殖次數','Breeding steps'],['預期孵蛋成本','Expected hatching cost'],['額外取得寶可夢','Additional Pokémon to obtain'],['招式習得等級','Level to learn move'],['計算方式','Calculation method'],
    ['資料來源：PokeAPI 公開資料庫（劍／盾，第八世代）原始學習表；蛋群統計、路徑與成本為依規則推導的衍生結果。D3.js v7 · 離線執行','Source: PokéAPI learnsets (Sword/Shield, Gen 8); egg-group statistics, routes and costs are derived under the documented rules. D3.js v7 · Offline.'],
    ['無性別','Genderless'],['僅雄性','Male only'],['僅雌性','Female only'],['等級提升（進化時）','Level-up (on evolution)'],['招式教學','Move tutor'],['初始招式來源 / 父方','Initial source / father'],['目標（子代）','Target (offspring)'],['不限','Any'],['蛋招式遺傳','Egg-move inheritance'],['中繼寶可夢','Intermediate Pokémon'],['♂（孵出後作父方）','♂ (hatched as father)'],
    ['請選擇目標寶可夢與蛋招式。','Select a target Pokémon and egg move.'],['在兩階段繁殖以內，找不到符合劍／盾規則的合法路徑（可能需要更長的遺傳鏈或其他取得方式）。','No verified legal route was found within two breeding steps; longer chains or other methods may be needed.'],
    ['否（未發現蛋群）','No (Undiscovered group)'],['特殊：百變怪','Special: Ditto'],['僅能與百變怪','Can breed with Ditto only'],['可','Yes'],['—（特殊蛋群）','— (special egg group)'],['無法傳遞（無性別）','Cannot transmit (genderless)'],['僅能作母方（無法以父方身分橋接）','Female parent only (cannot bridge as a father)'],['僅能作母方','Female parent only'],
    ['物種數（平方根色階）','Species count (sqrt color scale)'],['單一蛋群','Single egg group'],['雙蛋群','Dual egg group'],['沒有合法路線。','No legal route found.'],['寶可夢名稱','Pokémon name'],['蛋群 1','Egg group 1'],['蛋群 2','Egg group 2'],['是否可繁殖','Can breed?'],['潛在跨蛋群遺傳角色','Potential cross-group inheritance role'],['沒有符合條件的寶可夢。','No matching Pokémon.'],['點擊設為目標寶可夢','Click to set target Pokémon'],
    ['確認不存在（目前支援的規則下）','Confirmed unavailable under supported rules'],['原始資料缺失','Source data missing'],['特殊規則尚未支援，無法完整判定','Special rule unsupported; cannot determine'],['目前的篩選條件排除了所有候選','All candidates excluded by filters'],['目標本身（此招式為其蛋招式）','Target itself (this is its egg move)'],['否：無法習得此招式','No: cannot learn this move'],['否：屬於未發現／百變怪蛋群，無法傳遞招式','No: Undiscovered / Ditto egg group; cannot pass the move'],['未驗證：同家族成員，需要的繁殖方式不在目前支援的規則內','Unverified: breeding within the same family requires an unsupported rule'],['未驗證：僅為其蛋招式，兩階段內找不到能先傳給它的來源','Unverified: no donor found within two steps'],['否：未通過遺傳路徑驗證','No: inheritance route not verified'],
    ['清除篩選','Clear filters'],['沒有符合條件的招式來源。','No matching move sources.'],['請放寬搜尋文字、蛋群、學習方式或屬性等篩選條件。','Relax the search, egg-group, method or type filters.'],['沒有已驗證的合法來源','No verified legal source'],['顯示能學會此招式、但未驗證的寶可夢','Show Pokémon that can learn the move but are not verified as legal donors'],['所有招式','All moves'],['物理','Physical'],['特殊','Special'],['變化','Status'],['選擇「所有招式」後可依屬性／分類篩選','Choose All moves to filter by type / category'],
    ['已驗證：直接遺傳來源','Verified: direct donor'],['已驗證：中繼路線成員','Verified: intermediate donor'],['能學會，但未驗證為合法來源','Can learn move; not verified as a legal donor'],['經過','Includes group'],['不經過','Does not include group'],['目前的招式來源；點擊取消','Current donor; click to clear'],['點擊設為招式來源（視圖 3 依此篩選路線）','Click to set donor (filters View 3)'],['此頁無來源','No sources on this page'],['顯示的招式數','Moves displayed'],['可合法提供的蛋招式','Legally transferable egg moves'],['能學會的蛋招式','Learnable egg moves'],['‹ 上一頁','‹ Previous'],['下一頁 ›','Next ›'],['關閉並取消選取','Close and clear selection'],['✓ 已擁有','✓ Owned'],['加入已擁有的寶可夢','Add owned Pokémon'],['無法習得','Cannot learn'],['合法遺傳來源','Legal inheritance source'],['傳遞路線','Inheritance routes'],['在視圖 3 查看此路線 →','View this route in View 3 →'],
    ['可合法傳給目標的蛋招式','Egg moves transferable to target'],['能學會、但未驗證為合法來源','Can learn, but not verified as a donor'],['設為目標寶可夢','Set as target Pokémon'],['週期','cycles'],['隻','Pokémon'],['不適用','Not applicable'],['收合計算方式','Hide calculation method'],['移除','Remove'],['尚未加入','Not added'],['清除蛋群','Clear egg group'],['清除來源','Clear source'],['沒有路徑。','No paths.'],['清除蛋群條件','Clear egg-group filter'],['清除招式來源','Clear move-source filter'],['直接遺傳','Direct inheritance'],['經中繼遺傳','Via intermediate'],['原始值','Raw value'],['最大值','Maximum'],['正規化','Normalized'],['關閉','Close'],['招式來源（父方）','Move source (father)'],['目標','Target'],['中繼','Intermediate'],['無（皆已擁有）','None (all owned)'],['等級提升','Level up'],['招式學習器 TM/TR','TM/TR'],['（沒有蛋招式）','(No egg moves)'],['目前選取','Current selection'],['重設全部條件','Reset all conditions'],['中繼起點','Intermediate source'],['直接來源','Direct donor'],['蛋群','Egg group'],['招式來源','Move source'],['未選取','Not selected'],['前往對應分頁','Go to related tab'],
    // Further route explanations, tooltips, legends and numeric labels generated by EggPath.
    ['點擊選取此蛋群；再點一次取消','Click to select this egg group; click again to clear'],
    ['點擊選取此蛋群','Click to select this egg group'],['點擊選取兩蛋群的交集','Click to select the intersection'],
    ['該蛋群的物種總數','Total species in this egg group'],['此蛋群物種總數','Total species in this egg group'],['同時屬於兩蛋群','Belonging to both egg groups'],['其中雙蛋群','Of which dual-group'],['＊特殊蛋群：不參與一般跨種類招式遺傳','* Special egg group: excluded from normal cross-species inheritance'],
    ['非對角線最大值','Maximum off-diagonal value'],['目前標示：','Currently highlighted:'],['你選取的蛋群','the selected egg groups'],['的蛋群','egg groups of'],['點擊格子或長條可改選','Click a cell or bar to change selection'],['比較符合路線','Compare matching paths'],['條合法路線','legal routes'],['沒有符合','No matching'],['的合法路線','legal routes'],['選取仍保留，可再點一次取消','Selection remains; click again to clear'],
    ['是：可直接作為父方','Yes: directly usable as father'],['是（中繼）：先由其他寶可夢把招式遺傳給','Yes (intermediate): first inherit the move into'],['孵出雄性後再作父方','then hatch a male to use as father'],['是（中繼起點）：與目標無共同蛋群','Yes (intermediate source): shares no egg group with target'],['須經','requires transfer via'],['傳遞','transfer'],['否：與','No: with'],['無共同蛋群','no common egg group'],['兩階段內也沒有可用的中繼','no intermediate is available within two steps'],
    ['父方','father'],['母方','mother'],['須為雄性','must be male'],['須為雌性','must be female'],['雄性機率','probability of male'],['必須孵出雄性','must hatch as male'],['第 1 階段','first step'],['第 2 階段','second step'],['子代性別不限','offspring sex unrestricted'],['孵出','Hatch'],['產下','produce an egg'],['雄性','male'],['雌性','female'],['性別','Sex'],['路徑','Route'],['中繼','Intermediate'],
    ['初始招式來源','Initial move source'],['可以作為母方','Can serve as mother'],['可作父方','Can serve as father'],['不列為合法來源','not counted as a legal source'],['也不判定為不可能','nor judged impossible'],['規則尚未驗證','rule not verified'],['未驗證','Not verified'],['特殊規則未支援','Special rule unsupported'],['無法完整判定','Cannot determine completely'],['不存在取得路徑','No acquisition route exists'],['不含從其他世代傳入的個體','Excludes transfers from other generations'],['進化時','on evolution'],['招式學習器','TM/TR'],
    ['第一步共有','The first step has'],['種可用的起點','available starting Pokémon'],['此處列出取得成本最低者','Only the lowest acquisition cost is shown'],['成本最低','lowest cost'],['可替代起點','alternative starting points'],['能學會此招式','can learn this move'],['無法學會','cannot learn'],['能學會','can learn'],['無法習得','Cannot learn'],['經過蛋群','passes through egg group'],['來源全部以淡色顯示','all sources are shown faded'],['合法路線','legal paths'],
    ['目標（孵化個體）','Target (hatched offspring)'],['目前選取的格子','Selected cell'],['灰色名稱','Gray names'],['未驗證為合法來源','not verified as a legal donor'],['合法遺傳來源：','Legal inheritance source:'],['學習方式：','Learning method:'],['招式：','Move:'],['寶可夢：','Pokémon:'],['所屬蛋群','Egg groups'],['符合的路線','Matching paths'],['已驗證的合法來源','Verified legal sources'],['合法來源','Legal sources'],['可用的中繼','available intermediate'],['顯示的招式數','Moves displayed'],['頁無來源','no sources on this page'],['目前的候選來源','Current candidate donors'],
    ['平均剩餘 HP','Average remaining HP'],['效果絕佳','Super effective'],['免疫','Immune'],['普通','Normal'],['抵抗','Resistant'],['總數','Total count'],['相對成本','Relative cost'],['正規化','Normalized'],['最大值','Maximum value'],['代價','Cost'],['需要','Requires'],['沒有','None'],['此路線','this route'],['與','and'],['或','or'],['及','and'],['能','can'],
    ['步驟 1 · 取得招式','Step 1 · Acquire the move'],['步驟 2 · 繁殖 ①','Step 2 · Breed ①'],['步驟 3 · 繁殖 ②','Step 3 · Breed ②'],['選用 · 保育屋招式轉移','Optional · Nursery move transfer'],['共同蛋群','shared egg group'],['一族','family'],['孵化為','hatches as'],['進化為','evolve into'],['後作父方','then used as father'],['原始學習表','source learnset'],['衍生結果','derived results'],['保留','keep'],['移除','remove'],
    ['目標本身','Target Pokémon'],['目前的','Current '],['來源寶可夢','Donor Pokémon'],['額外取得需求','Additional acquisition needs'],['各階段蛋群','Egg groups by step'],['繁殖','Breed'],['步驟','Step'],['已擁有','Owned'],['種','species'],['條','paths'],['次','times'],['顆','eggs'],['第','No. '],['點擊','Click'],['選取','Select'],['取消選取','Deselect'],['篩選','Filter'],['符合','Matching'],['路線','routes'],['回合','turns'],['成功命中','on hit'],['點此','Click here']
  ];

  for (var i = 0; i < PAIRS.length; i++) termLookup.set(PAIRS[i][0], PAIRS[i][1]);
  // Additional dynamic labels and split text around inline markup.
  const messages = {
    "再點一次取消": "click again to clear",
    "點擊選取兩蛋群的交集；再點一次取消": "Click to select the intersection. Click again to clear.",
    "的蛋群": "egg groups",
    "圖鑑分頁": "Pokédex pages",
    "離線互動式寶可夢視覺分析平台": "Offline Pokémon analytics",
    "整合戰鬥定位": "Battle roles",
    "隊伍互補": "Team synergy",
    "蛋招式遺傳與攜帶物戰術決策": "Egg moves and held items",
    "寶可夢視覺分析平台": "Pokémon visual analytics",
    "寶可夢資料分析裝飾圖": "Pokémon analysis illustration",
    "目前是可開啟的整合預留頁": "are available as integration placeholders",
    "組員完成後": "Once the modules are ready",
    "在": "in",
    "更新連結即可": "update the links",
    "已有可互動原型": "has an interactive prototype",
    "編號": "number",
    "所有程式": "All code",
    "圖表套件": "chart libraries",
    "資料與圖片可儲存在本機": "data and images can be stored locally",
    "無需後端": "No backend required",
    "開啟": "Open",
    "即可進入": "to begin",
    "找不到": "Missing",
    "資料或": "data or",
    "請確認": "Check that",
    "已存在": "exists",
    "色違": "Shiny",
    "圖鑑編號": "Dex No.",
    "型態": "Form",
    "找不到符合條件的寶可夢": "No Pokémon found",
    "請試試其他名稱": "Try another name",
    "編號或屬性": "number or type",
    "筆": "records",
    "每頁最多": "per page",
    "寶可夢資料表沒有可使用的資料": "No Pokémon data available",
    "已載入": "Loaded",
    "隻寶可夢": "Pokémon",
    "個資料列": "records",
    "資料為本機": "Local data",
    "圖鑑無法載入": "Unable to load the Pokédex",
    "請先確認": "Check that",
    "初始化檔案已存在": "the initialization file exists",
    "在專案根目錄執行": "Run from the project root",
    "確認": "Verify that",
    "已產生": "was generated",
    "並重新整理網頁": "and refresh the page",
    "暫停": "Pause",
    "音樂檔載入失敗": "Music failed to load",
    "請檢查": "Check",
    "的路徑": "path",
    "瀏覽器不支援": "Unsupported browser feature",
    "尚未播放成功": "Playback failed",
    "請確認音訊權限及音檔位置": "Check audio permissions and file location",
    "正在載入本機資料": "Loading local data",
    "搜尋": "Search",
    "中文": "Chinese",
    "例如": "e.g.",
    "卡": "ka",
    "皮卡丘": "Pikachu",
    "傳說": "Legendary",
    "幻之寶可夢": "Mythical Pokémon",
    "預設型態": "default forms",
    "暴鯉龍": "Gyarados",
    "弱點熱圖": "Weakness heatmap",
    "怕": "Weak",
    "系統把所有": "Group all",
    "劍": "Sword",
    "盾": "Shield",
    "可用的寶可夢依": "available Pokémon by",
    "屬性組合": "type combination",
    "分組": "groups",
    "逐一試著放進這個位置": "try each in this slot",
    "計算整隊": "and calculate the team's",
    "會下降多少": "reduction",
    "越往左越好": "further left is better",
    "滑鼠移到長條上可預覽": "Hover over a bar for a preview",
    "熱圖和弱點總表會暫時換成替換後的樣子": "The heatmap and summary show the proposed team",
    "點一下會列出這個屬性組合的寶可夢讓你選": "Click to choose a Pokémon with that typing",
    "寶可夢蛋招式遺傳視覺分析系統": "Pokémon Egg Move Explorer",
    "格": "slot",
    "視圖": "View",
    "新增": "Add",
    "請選擇目標寶可夢與蛋招式": "Select a target Pokémon and egg move",
    "在劍": "in Sword",
    "盾的蛋招式表中沒有此招式": "Shield does not list this egg move",
    "因此不存在蛋招式遺傳路徑": "so no inheritance path exists",
    "的家族沒有可作為母方": "has no eligible mother in its family",
    "可為雌性": "female possible",
    "且非未發現蛋群": "outside the Undiscovered group",
    "的成員": "members",
    "只能與百變怪繁殖": "can only breed with Ditto",
    "因此沒有跨種類的蛋招式遺傳路徑": "so cross-species inheritance is unavailable",
    "家族成員自己會此招式": "A family member knows this move",
    "與百變怪繁殖後傳給子代": "passing it on via Ditto",
    "屬於本系統尚未驗證的規則": "is unverified",
    "不列為合法路徑": "excluded from legal paths",
    "子代": "offspring",
    "蛋即可": "egg needed",
    "階段母方": "mother in stage",
    "期望": "Expected",
    "蛋": "Egg",
    "取得雄性": "to obtain a male",
    "在兩階段繁殖以內": "Within two breeding stages",
    "找不到符合劍": "no legal Sword",
    "盾規則的合法路徑": "Shield path was found",
    "可能需要更長的遺傳鏈或其他取得方式": "A longer chain or another method may be needed",
    "全為雄性": "is male only",
    "只能由": "requires a mother from",
    "一族作為母方產下": "family",
    "特殊產蛋規則": "special breeding rule",
    "本系統尚未支援這條規則": "This rule is unsupported",
    "因此不列為合法來源": "so this source is excluded",
    "的家族沒有可作為母方的成員": "has no eligible mother in its family",
    "能以非蛋招式的方式學會此招式": "can learn this move without breeding",
    "牠們與百變怪繁殖時能否把招式傳給子代": "Inheritance via Ditto",
    "的家族只能與百變怪繁殖": "can only breed with Ditto",
    "而家族中沒有任何成員能以等級提升": "and no family member learns this move by level",
    "或招式教學學會此招式": "or tutor",
    "在支援的規則下不存在取得路徑": "No path under supported rules",
    "階段的遺傳鏈才能傳到": "stages to reach",
    "本系統只列舉兩階段以內的路徑": "Only paths of up to two stages are listed",
    "這類路徑尚未逐步驗證": "Longer paths are unverified",
    "盾沒有任何寶可夢能以等級提升": "Shield has no Pokémon learning it by level",
    "無法作為遺傳起點": "Cannot start inheritance",
    "能學會此招式的寶可夢都無法透過共同蛋群": "No learner can pass this move through shared egg groups",
    "不限階段數": "at any depth",
    "把招式傳到": "to",
    "否": "No",
    "未發現蛋群": "Undiscovered group",
    "無法傳遞": "Cannot pass moves",
    "跨蛋群橋接者": "Bridge between egg groups",
    "之間傳遞招式": "pass moves between groups",
    "無法以父方身分橋接": "Cannot bridge as a father",
    "單一蛋群內傳遞": "Within one egg group",
    "不參與一般跨種類招式遺傳": "Excluded from standard cross-species inheritance",
    "選取此蛋群": "select this group",
    "選取兩蛋群的交集": "select the intersection",
    "物種數": "Species",
    "平方根色階": "Square-root scale",
    "物種總數": "Total species",
    "共有": "has",
    "來源": "Source",
    "的路線": "paths",
    "選取仍保留": "Selection retained",
    "可再點一次取消": "click again to clear",
    "的寶可夢": "Pokémon",
    "同時屬於": "belongs to both",
    "沒有符合條件的寶可夢": "No matching Pokémon",
    "確認不存在": "Confirmed unavailable",
    "目前支援的規則下": "under supported rules",
    "特殊規則尚未支援": "Unsupported special rule",
    "此招式為其蛋招式": "this is an egg move",
    "無法習得此招式": "Cannot learn this move",
    "是": "Yes",
    "可直接作為父方": "Eligible father",
    "先由其他寶可夢把招式遺傳給": "First pass the move to",
    "與目標無共同蛋群": "No group shared with the target",
    "屬於未發現": "Undiscovered",
    "百變怪蛋群": "Ditto group",
    "無法傳遞招式": "Cannot pass moves",
    "無法作為父方": "Ineligible father",
    "同家族成員": "Family member",
    "需要的繁殖方式不在目前支援的規則內": "Breeding method unsupported",
    "僅為其蛋招式": "Egg move only",
    "兩階段內找不到能先傳給它的來源": "No source within two stages",
    "未通過遺傳路徑驗證": "Path unverified",
    "列出的同一條中繼路線以": "uses",
    "為起點": "as the initial source",
    "招式": "Move",
    "需要讓母方攜帶薰香才能孵出": "requires the mother to hold incense",
    "本系統不支援薰香": "Incense is unsupported",
    "的蛋招式表計算": "egg move list used",
    "專屬的蛋招式": "exclusive egg moves",
    "未列入": "excluded",
    "屬特殊規則未支援": "unsupported special rule",
    "盾沒有可遺傳的蛋招式": "Shield has no egg moves",
    "沒有符合條件的招式來源": "No matching sources",
    "放寬篩選後共有": "Relaxing filters gives",
    "種已驗證的合法來源": "verified sources",
    "請放寬搜尋文字": "Broaden your search",
    "學習方式或屬性等篩選條件": "learning method or type filters",
    "這些蛋招式": "These egg moves",
    "未驗證的可能來源": "Unverified potential sources",
    "不是已確認的合法來源": "unconfirmed",
    "也沒有被判定為不可能": "not ruled out",
    "顯示能學會此招式": "Show Pokémon that learn this move",
    "但未驗證的寶可夢": "but remain unverified",
    "經由同時屬於": "via a member of both",
    "的橋樑寶可夢傳遞": "groups",
    "蛋群內配對": "within-group pairing",
    "下方來源全部以淡色顯示": "All sources below are dimmed",
    "不會有符合的路線": "No matching routes",
    "蛋群選取仍保留": "Group selection retained",
    "可在頂部": "At the top",
    "沒有已驗證合法來源的蛋招式": "Egg moves without verified sources",
    "選取該招式可查看原因": "Select a move for details",
    "後可依屬性": "to filter by type",
    "分類篩選": "or category",
    "交集": "Intersection",
    "直接": "direct",
    "能學會但未驗證": "Learns it but unverified",
    "個蛋招式": "egg moves",
    "以目前的目標": "Use the current target",
    "在視圖": "in view",
    "不是": "is not",
    "的已驗證合法來源": "verified source",
    "無法設為招式來源": "Cannot select as a source",
    "不在經過蛋群": "No route via group",
    "的合法路線中": "matches",
    "請先清除蛋群條件再選取": "Clear the group filter first",
    "對照用": "Reference",
    "已驗證": "Verified",
    "直接遺傳來源": "Direct source",
    "中繼路線成員": "Chain member",
    "但未驗證為合法來源": "unverified source",
    "所選蛋群": "selected group",
    "點擊設為招式來源": "Select as source",
    "依此篩選路線": "filter routes",
    "分類": "Category",
    "威力": "Power",
    "點擊設為目標蛋招式": "Set as target egg move",
    "三個視圖同步": "Updates all three views",
    "的蛋招式": "egg moves",
    "的目標蛋招式": "target egg move",
    "孵化個體": "Hatchling",
    "依此篩選": "Filter by this",
    "的來源": "sources",
    "淡色": "Dimmed",
    "能學會但未驗證為合法來源": "Learns the move but unverified as a source",
    "可合法提供": "Can pass on",
    "招": "moves",
    "依目前篩選後的": "Based on",
    "個招式計算": "filtered moves",
    "共": "total",
    "招式名稱": "Move name",
    "查看此路線": "View route",
    "合法性以目標": "Eligibility depends on the target",
    "為準": "selected",
    "沿用遺傳路徑驗證結果": "Uses verified routes",
    "最多兩階段": "up to two stages",
    "以此招式比較路徑": "Compare paths for this move",
    "比較此來源的": "Compare this source's",
    "條路線": "routes",
    "在進化時學會此招式": "Learned on evolution",
    "沒有對應的習得等級": "No learning level",
    "不是以等級提升學會此招式": "Not learned by level",
    "完整合法路徑集合": "full set of legal paths",
    "等權重加總": "summed with equal weights",
    "四項成本": "Four costs",
    "期望蛋數": "Expected eggs",
    "孵化週期": "Egg cycles",
    "遺傳規則": "Inheritance rules",
    "子代種類由母方決定": "The mother determines the offspring species",
    "父方須與母方共享至少一個蛋群": "Both parents must share an egg group",
    "子代種類的蛋招式表含該招式": "If the move is an egg move for the offspring",
    "且父方會此招式": "and the father knows it",
    "子代孵化時即會": "the offspring hatches with it",
    "百變怪無法把其他種類的招式傳給子代": "Ditto cannot pass moves across species",
    "保育屋招式轉移": "Nursery transfer",
    "兩隻同種寶可夢一起寄放": "Leave two Pokémon of the same species together",
    "若一隻會另一隻能學的蛋招式": "If one knows an eligible egg move",
    "另一隻即可學會": "the other can learn it",
    "本系統列舉至多兩階段繁殖": "Up to two breeding stages",
    "含影響繁殖的地區": "including relevant regional",
    "性別型態": "sex forms",
    "不使用薰香": "excluding incense",
    "依共用條件篩選": "Apply shared filters",
    "條合法路徑": "legal paths",
    "是部分中繼路線的可替代起點": "can also start some chains",
    "成本仍以路徑搜尋選出的起點計算": "Costs use the original starting point",
    "正規化基準": "Normalization basis",
    "僅最短": "Shortest only",
    "學會": "learns",
    "請至少勾選一項成本": "Select at least one cost",
    "目前總長度皆為": "All totals are",
    "依路徑代號排列": "sorted by route ID",
    "沒有符合目前條件的合法路徑": "No matching legal paths",
    "這組目標與招式共有": "Total paths for this pair",
    "但沒有一條同時符合": "none match both",
    "交集條件要求路線中有橋樑寶可夢": "Intersection requires a bridge Pokémon",
    "以其中一個蛋群接收招式": "receiving through one group",
    "再以另一個蛋群傳出": "passing through the other",
    "勾選項目的正規化值等權重加總": "Equal sum of selected normalized values",
    "取得招式": "Learn the move",
    "讓雄性": "Teach male",
    "孵出會此招式的": "Hatch an offspring with the move",
    "選用": "Optional",
    "若": "If",
    "你已擁有": "you own",
    "另有": "you have",
    "一隻想保留的": "another",
    "可將孵出的個體": "leave the hatchling",
    "進化至同種後": "once evolved to the same species",
    "與它一起寄放於保育屋": "with it in the Nursery",
    "把此蛋招式轉移過去": "to transfer the egg move",
    "不需再孵蛋": "without hatching another egg",
    "會此招式的雄性": "male with this move",
    "皆已擁有": "all owned",
    "蛋孵化為": "hatches as",
    "再進化": "then evolves",
    "招式取得方式": "Acquisition method",
    "性別限制": "Sex requirements",
    "此中繼路徑另有": "This chain has",
    "種可替代的初始來源": "alternative sources",
    "此處顯示由路徑搜尋選出的一種": "One is shown",
    "已擁有者優先": "owned sources preferred",
    "已取消招式來源": "Source cleared",
    "它不在符合目前目標": "No legal route matches the target",
    "招式與蛋群的合法路線中": "move and egg group",
    "重設情境": "Reset scenario",
    "階級": "Stage",
    "詳細說明": "Details",
    "找不到本機資料包": "Local data missing",
    "請在專案根目錄執行": "Run from the project root",
    "符合條件": "Matches",
    "框選範圍內": "Within selection",
    "找到": "Found",
    "點選加入": "Click to add",
    "移出比較": "Remove from comparison",
    "最多": "up to",
    "找不到符合的寶可夢": "No matching Pokémon",
    "篩選範圍外": "Outside filters",
    "選取後仍會顯示": "Still shown when selected",
    "幻之": "Mythical",
    "寶可夢能力散佈圖": "Pokémon scatterplot",
    "顏色代表戰鬥定位": "Color indicates role",
    "篩選外": "outside filters",
    "點選散佈圖的點或平行座標的線": "Select a scatter point or parallel line",
    "最多可加入": "Compare up to",
    "隻寶可夢比較": "Pokémon",
    "再點一次即可移除": "Click again to remove",
    "種族值數值": "Base stat values",
    "長度比雷達圖的面積更容易精確比較": "Lengths are easier to compare than radar areas",
    "存在": "exists",
    "資料載入完成": "Loaded",
    "資料快照": "Snapshot",
    "倍": "×",
    "部分瀏覽器以": "Some browsers",
    "開啟時不能用": "cannot use",
    "換": "Replace",
    "替換第": "Replace slot",
    "隊伍已滿": "Team full",
    "請先按某隻的": "First click",
    "只列出": "Only showing",
    "可用的寶可夢": "available Pokémon",
    "越低越好": "lower is better",
    "各屬性": "each type",
    "減": "minus",
    "抗": "Resist",
    "的加總": "total",
    "見下方說明": "see below",
    "隻以上隊員怕的攻擊屬性數": "members weak to this type",
    "能用本系招式打出": "STAB can deal",
    "倍的防守屬性數": "× against these types",
    "危險線": "Danger line",
    "攻擊整隊": "against the team",
    "能剋制的隊員數": "Members with coverage",
    "下方為防守屬性": "Defending types below",
    "對手是": "Against",
    "屬性時": "type",
    "能用本系招式打": "STAB deals",
    "整隊本系招式都打不出": "No STAB move deals",
    "本系能剋制": "STAB coverage",
    "屬性的": "type",
    "本系可剋制": "STAB coverage",
    "替換": "Replace",
    "新增一隻": "Add one",
    "先加入至少一隻隊員": "Add at least one member",
    "才能計算替換建議": "to see suggestions",
    "沒有符合篩選條件的候選": "No matching candidates",
    "曝險下降": "Exposure decreases",
    "變好": "better",
    "曝險上升": "Exposure increases",
    "變差": "worse",
    "替換後": "After swap",
    "代表寶可夢": "Examples",
    "危險": "Danger",
    "打點": "Coverage",
    "等": "of",
    "點一隻放進第": "Choose one for slot",
    "依種族值總和排序": "sorted by base stat total",
    "可用寶可夢": "available Pokémon",
    "種屬性": "types",
    "隊伍會記在網址": "The URL stores your team",
    "可以直接分享給組員": "share it with your team",
    "輸入中文": "Enter Chinese",
    "英文名稱": "English name",
    "目前": "Current",
    "個符合項目": "matches",
    "下拉選擇或按": "choose below or press",
    "套用": "to apply",
    "找不到符合的道具": "No matching item",
    "保留目前選擇": "current selection retained",
    "有多個符合項目": "Multiple matches",
    "請從下拉選擇": "choose from the list",
    "被動": "Passive",
    "當前能力": "Current stats",
    "階級修正": "stage adjustments",
    "不含道具": "excluding items",
    "進階配置": "Advanced settings",
    "能力增幅": "Stat boosts",
    "接棒與持續效果": "Baton Pass and ongoing effects",
    "能力": "Stats",
    "充電延續": "Charge active",
    "接棒階級表示之前回合傳遞的階級": "Passed stages come from previous turns",
    "與自身階級相加後限制為": "Added to own stages and limited to",
    "面板值不含階級": "Raw stats exclude stages",
    "道具與條件修正": "items and conditions",
    "單次": "single hit",
    "段": "hits",
    "預設": "Default",
    "固定": "Fixed",
    "條件特性開關": "Conditional ability",
    "開": "On",
    "魔法空間": "Magic Room",
    "多數道具效果受抑制": "Most items suppressed",
    "最大": "Max",
    "原始": "Base",
    "總計": "Total",
    "物理招式": "Physical move",
    "特殊招式": "Special move",
    "本回合會計算此招式": "Used this turn",
    "此招式在切換攻守方向後使用": "Used when sides switch",
    "重力": "Gravity",
    "奇妙空間": "Wonder Room",
    "戲法空間": "Trick Room",
    "速度提示": "speed hint",
    "防守方目前": "Defender at",
    "點擊設定血量門檻": "Click to set HP threshold",
    "剩": "Left",
    "達傷害門檻": "Threshold met",
    "攻擊後剩餘": "HP remaining",
    "本次扣除": "Damage taken",
    "原已損失": "Already lost",
    "回合內": "turns",
    "平均剩": "Mean HP left",
    "傷害範圍": "Damage range",
    "回合擊倒率": "turn KO chance",
    "橫軸": "X axis",
    "縱軸": "Y axis",
    "接棒不變": "Passed stages stay fixed",
    "色深為傷害達目前": "Color shows the chance of reaching current",
    "的機率": "probability",
    "達門檻": "Threshold met",
    "不含道具及特性": "excluding items and abilities",
    "主要": "Key stat",
    "同速": "Speed tie",
    "攻擊方優先": "Attacker first",
    "防守方優先": "Defender first",
    "僅比較速度": "speed only",
    "成功命中傷害": "Damage on hit",
    "指定": "Selected",
    "成功命中條件": "On hit",
    "傷害達": "Damage reaches",
    "引擎修正後": "after modifiers",
    "目前情境無法計算": "Cannot calculate this scenario",
    "請調整招式或條件": "Adjust the move or conditions",
    "劍盾資料": "Sword/Shield",
    "示範資料": "Demo",
    "可選物種": "species",
    "種引擎道具": "items",
    "無須": "No need for",
    "物攻": "Atk",
    "物防": "Def",
    "目前資料未收錄此特性的效果說明": "Ability effect unavailable",
    "戰鬥效果摘要": "Battle effect summary",
    "劍盾遊戲說明": "Sword/Shield description",
    "一般資料說明": "General description",
    "未收錄": "Unavailable",
    "未攜帶道具": "No held item",
    "不會獲得攜帶物的額外效果": "no additional effect",
    "基準": "Baseline",
    "目前資料未收錄此道具的效果": "Item effect unavailable",
    "不保證可於": "Legality uncertain in",
    "合法使用": "games",
    "一般英文資料": "English reference",
    "不支援此寶可夢型態": "Unsupported form",
    "請選擇可計算的攻擊招式": "Select a damaging move",
    "戰鬥情形分析": "Battle Scenario Analysis",
    "教學用單回合分析": "Single-turn teaching tool",
    "隻": "Pokémon",
    "種": "species",
    "次": "times",
    "回合": "turns",
    "蛋群": "Egg group",
    "的": "of",
    "全部": "All",
    "擊倒率": "KO chance",
    "英文": "English",
    "可": "Yes",
    "與": "and",
    "以": "via",
    "條": "routes",
    "屬性": "Type",
    "隊員": "Members",
    "或": "or",
    "無": "None",
    "我方": "Your",
    "對方": "Opponent",
    "選取": "Select",
    "火": "Fire",
    "水": "Water",
    "電": "Electric",
    "草": "Grass",
    "冰": "Ice",
    "毒": "Poison",
    "蟲": "Bug",
    "龍": "Dragon",
    "惡": "Dark",
    "鋼": "Steel",
    "所有程式、圖表套件、資料與圖片可儲存在本機。無需後端 API；開啟": "Store code, libraries, data and images locally. No backend API is required. Open",
    "AC1、AC3、AC5 目前是可開啟的整合預留頁；組員完成後，在": "AC1, AC3 and AC5 have integration pages. Update the links in",
    "更新連結即可。AC9 已有可互動原型。": "when ready. AC9 has an interactive prototype.",
    "四項成本的單位不同，不直接相加原始值。每項先除以該項的最大值：": "The four costs use different units. Divide each by its maximum before adding them: ",
    "，範圍 0–1。": ", ranging from 0 to 1. ",
    "取自目前「目標寶可夢＋目標招式」的": "is based on the current target and move across the ",
    "（次）：直接遺傳 1 次；經中繼遺傳 2 次。": " (count): one for direct inheritance and two via an intermediate.",
    "（週期）：Σ（期望蛋數 × 孵化週期）。中繼寶可夢必須孵出雄性，期望蛋數 = 1 ÷ 雄性機率；性別機率已包含在此，不另計性別成本。": " (cycles): Σ(expected eggs × hatch cycles). An intermediate must be male, so expected eggs = 1 ÷ male probability. This already accounts for sex.",
    "（隻）：路徑需要、但不在「已擁有」清單中的父方或母方數量。": ": the number of required parents you do not own.",
    "，只加總勾選的項目；四項各自最長 1，經最大值正規化後": ". Only selected costs count. Each contributes up to 1. The normalized costs are ",
    "未發現蛋群、無性別、百變怪無法把其他種類的招式傳給子代。": "Undiscovered Pokémon, genderless Pokémon and Ditto cannot pass moves between species.",
    "本系統列舉至多兩階段繁殖；含影響繁殖的地區／性別型態，不使用薰香。": "Search covers up to two stages and relevant regional and gender forms. Incense is excluded.",
    "以目前的目標、招式在視圖 3 比較合法路線": "Compare legal routes for the current target and move in view 3",
    "色深為傷害達目前 HP 的機率": "Color indicates the probability of reaching current HP",
    "劍／盾": "Sword/Shield",
    "（目前）": "(current) ",
    "種劍盾資料可選物種／型態": "Sword/Shield species and forms",
    "無須 API Key": "No API key required",
    "可用寶可夢／型態": "available Pokémon and forms",
    "隊伍會記在網址（#team=…），可以直接分享給組員。": "Share the team via the URL (#team=…).",
    "系統把所有《劍／盾》可用的寶可夢依「屬性組合」分組，逐一試著放進這個位置，計算整隊": "Each Sword/Shield type combination is tested in this slot to see how much the team’s ",
    "會下降多少（越往左越好）。": " drops. Further left is better.",
    "，熱圖和弱點總表會暫時換成替換後的樣子；點一下會列出這個屬性組合的寶可夢讓你選。": " in the heatmap and summary. Click to choose a Pokémon of that typing.",
    "隊伍已滿，請先按某隻的「⇄ 換」": "Team full. Click ⇄ Replace on a member first.",
    "未攜帶道具，不會獲得攜帶物的額外效果。": "No held item effects.",
    "傷害達 HP 門檻": "Damage reaches HP threshold",
    "道具搜尋": "Item search",
    "，切換「僅最短路徑」、改變排序、勾選或取消成本、點選路徑都不會改變它；\n      更換目標寶可夢、目標招式或「已擁有的寶可夢」時才重新計算。某項最大值為 0 時，該項正規化值全部為 0。": ". Sorting, showing only shortest paths, toggling costs and selecting paths do not affect it. Only changes to target, move or owned Pokémon trigger recalculation. A zero maximum gives zero for every normalized value.",
    "，全部勾選時範圍 0–4。\n      它只用於排序與比較，不是實際時間、實際孵蛋數量或官方難度分數；原始值請將滑鼠移到長條上查看。": ", ranging from 0 to 4 with all costs selected. Use this score only to compare and rank routes. It does not measure time, eggs or official difficulty. Hover over a bar for raw values.",
    "（Lv.）：初始招式來源以等級提升學會此招式的等級，直接取自劍／盾學習表（Lv.1 即為 1）。\n          「進化時習得」在資料中沒有對應的等級，標示為": " (Lv.): the level at which the first donor learns the move in Sword/Shield (Lv. 1 counts as 1). Evolution moves have no level and are marked ",
    "：不列入該項最大值、不畫線段、不加入總長度，依此項排序時排在最後。\n          劍／盾的蛋招式都不在 TM/TR 與招式教學中，因此不需要其他取得方式的成本。": ": excluded from the maximum and total, omitted from the bar and sorted last. These Sword/Shield egg moves require no separate TM/TR or tutor cost."
  };
  Object.entries(messages).forEach(([zh, en]) => termLookup.set(zh, en));
  function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // Sword/Shield English item text missing from AC9, extracted from
  // VisualDexData.tables.item_flavor_text (language 9, version group 20).
  const itemText = {
    "roseliberry": "If held by a Pokémon, this Berry will lessen the damage taken from one supereffective Fairy-type attack.",
    "rustedsword": "It is said that a hero used this sword to halt a terrible disaster in ancient times. But it’s grown rusty and worn.",
    "rustedshield": "It is said that a hero used this shield to halt a terrible disaster in ancient times. But it’s grown rusty and worn.",
    "fossilizedbird": "The fossil of an ancient Pokémon that once soared through the sky. What it looked like is a mystery.",
    "fossilizedfish": "The fossil of an ancient Pokémon that once lived in the sea. What it looked like is a mystery.",
    "fossilizeddrake": "The fossil of an ancient Pokémon that once roamed the land. What it looked like is a mystery.",
    "fossilizeddino": "The fossil of an ancient Pokémon that once lived in the sea. What it looked like is a mystery.",
    "strawberrysweet": "A strawberry-shaped sweet. When a Milcery holds this, it will spin around happily.",
    "lovesweet": "A heart-shaped sweet. When a Milcery holds this, it spins around happily.",
    "berrysweet": "A berry-shaped sweet. When a Milcery holds this, it spins around happily.",
    "cloversweet": "A clover-shaped sweet. When a Milcery holds this, it spins around happily.",
    "flowersweet": "A flower-shaped sweet. When a Milcery holds this, it spins around happily.",
    "starsweet": "A star-shaped sweet. When a Milcery holds this, it spins around happily.",
    "ribbonsweet": "A ribbon-shaped sweet. When a Milcery holds this, it spins around happily.",
    "sweetapple": "A peculiar apple that can make a certain species of Pokémon evolve. It’s exceptionally sweet.",
    "tartapple": "A peculiar apple that can make a certain species of Pokémon evolve. It’s exceptionally tart.",
    "throatspray": "Raises Sp. Atk when a Pokémon uses a sound-based move.",
    "ejectpack": "An item to be held by a Pokémon. When the holder’s stats are lowered, it will be switched out of battle.",
    "heavydutyboots": "These boots prevent the effects of traps set on the battlefield.",
    "blunderpolicy": "Raises Speed sharply when a Pokémon misses with a move because of accuracy.",
    "roomservice": "An item to be held by a Pokémon. Lowers Speed when Trick Room takes effect.",
    "utilityumbrella": "An item to be held by a Pokémon. This sturdy umbrella protects the holder from the effects of rain and harsh sunlight.",
    "tr00": "A frenetic dance to uplift the fighting spirit. This sharply raises the user’s Attack stat.",
    "tr01": "The user drops onto the target with its full body weight. This may also leave the target with paralysis.",
    "tr02": "The target is scorched with an intense blast of fire. This may also leave the target with a burn.",
    "tr03": "The target is blasted by a huge volume of water launched under great pressure.",
    "tr04": "The user attacks everything around it by swamping its surroundings with a giant wave.",
    "tr05": "The target is struck with an icy-cold beam of energy. This may also leave the target frozen.",
    "tr06": "A howling blizzard is summoned to strike opposing Pokémon. This may also leave the opposing Pokémon frozen.",
    "tr07": "A powerful low kick that makes the target fall over. The heavier the target, the greater the move’s power.",
    "tr08": "A strong electric blast crashes down on the target. This may also leave the target with paralysis.",
    "tr09": "A wicked thunderbolt is dropped on the target to inflict damage. This may also leave the target with paralysis.",
    "tr10": "The user sets off an earthquake that strikes every Pokémon around it.",
    "tr11": "The target is hit by a strong telekinetic force. This may also lower the target’s Sp. Def stat.",
    "tr12": "The user relaxes and lightens its body to move faster. This sharply raises the Speed stat.",
    "tr13": "The user takes a deep breath and focuses so that critical hits land more easily.",
    "tr14": "The user waggles a finger and stimulates its brain into randomly using nearly any move.",
    "tr15": "The target is attacked with an intense blast of all-consuming fire. This may also leave the target with a burn.",
    "tr16": "The user charges at the target and may make it flinch.",
    "tr17": "The user temporarily empties its mind to forget its concerns. This sharply raises the user’s Sp. Def stat.",
    "tr18": "The user drains the target’s blood. The user’s HP is restored by half the damage taken by the target.",
    "tr19": "The user strikes with a simultaneous three-beam attack. This may also burn, freeze, or paralyze the target.",
    "tr20": "The user creates a substitute for itself using some of its HP. The substitute serves as the user’s decoy.",
    "tr21": "An all-out attack that becomes more powerful the less HP the user has.",
    "tr22": "Unsanitary sludge is hurled at the target. This may also poison the target.",
    "tr23": "The user lays a trap of spikes at the opposing team’s feet. The trap hurts Pokémon that switch into battle.",
    "tr24": "The user rampages and attacks for two to three turns. The user then becomes confused.",
    "tr25": "The user materializes an odd psychic wave to attack the target. This attack does physical damage.",
    "tr26": "The user endures any attack with at least 1 HP. Its chance of failing rises if it is used in succession.",
    "tr27": "While it is asleep, the user randomly uses one of the moves it knows.",
    "tr28": "Using its tough and impressive horn, the user rams into the target with no letup.",
    "tr29": "The user switches places with a party Pokémon in waiting and passes along any stat changes.",
    "tr30": "The user compels the target to keep using the move it encored for three turns.",
    "tr31": "The target is slammed with a steel-hard tail. This may also lower the target’s Defense stat.",
    "tr32": "The user crunches up the target with sharp fangs. This may also lower the target’s Defense stat.",
    "tr33": "The user hurls a shadowy blob at the target. This may also lower the target’s Sp. Def stat.",
    "tr34": "Two turns after this move is used, a hunk of psychic energy attacks the target.",
    "tr35": "The user attacks in an uproar for three turns. During that time, no Pokémon can fall asleep.",
    "tr36": "The user attacks by exhaling hot breath on opposing Pokémon. This may also leave those Pokémon with a burn.",
    "tr37": "The target is taunted into a rage that allows it to use only attack moves for three turns.",
    "tr38": "The user catches the target off guard and swaps its held item with its own.",
    "tr39": "The user attacks the target with great power. However, this also lowers the user’s Attack and Defense stats.",
    "tr40": "The user employs its psychic power to exchange Abilities with the target.",
    "tr41": "The user launches a kick that lands a critical hit more easily. This may also leave the target with a burn.",
    "tr42": "The user lets loose a horribly echoing shout with the power to inflict damage.",
    "tr43": "The user attacks the target at full power. The attack’s recoil harshly lowers the user’s Sp. Atk stat.",
    "tr44": "The user absorbs a mystical power from space to raise its Defense and Sp. Def stats.",
    "tr45": "The user attacks by shooting muddy water at opposing Pokémon. This may also lower their accuracy.",
    "tr46": "The user hardens its body’s surface like iron, sharply raising its Defense stat.",
    "tr47": "The user slashes the target with huge sharp claws.",
    "tr48": "The user tenses its muscles to bulk up its body, raising both its Attack and Defense stats.",
    "tr49": "The user quietly focuses its mind and calms its spirit to raise its Sp. Atk and Sp. Def stats.",
    "tr50": "The user handles a sharp leaf like a sword and attacks by cutting its target. Critical hits land more easily.",
    "tr51": "The user vigorously performs a mystic, powerful dance that raises its Attack and Speed stats.",
    "tr52": "The user tackles the target with a high-speed spin. The slower the user compared to the target, the greater the move’s power.",
    "tr53": "The user fights the target up close without guarding itself. This also lowers the user’s Defense and Sp. Def stats.",
    "tr54": "The user lays a trap of poison spikes at the feet of the opposing team. The spikes will poison opposing Pokémon that switch into battle.",
    "tr55": "The user cloaks itself in fire and charges the target. This also damages the user quite a lot. This attack may leave the target with a burn.",
    "tr56": "The user lets loose a blast of aura power from deep within its body at the target. This attack never misses.",
    "tr57": "The target is stabbed with a tentacle, arm, or the like steeped in poison. This may also poison the target.",
    "tr58": "The user releases a horrible aura imbued with dark thoughts. This may also make the target flinch.",
    "tr59": "The user slams a barrage of hard-shelled seeds down on the target from above.",
    "tr60": "The user slashes at the target by crossing its scythes or claws as if they were a pair of scissors.",
    "tr61": "The user generates a damaging sound wave by vibration. This may also lower the target’s Sp. Def stat.",
    "tr62": "The target is attacked with a shock wave generated by the user’s gaping mouth.",
    "tr63": "The user attacks with a ray of light that sparkles as if it were made of gemstones.",
    "tr64": "The user heightens its mental focus and unleashes its power. This may also lower the target’s Sp. Def stat.",
    "tr65": "The user draws power from nature and fires it at the target. This may also lower the target’s Sp. Def stat.",
    "tr66": "The user tucks in its wings and charges from a low altitude. This also damages the user quite a lot.",
    "tr67": "The user makes the ground under the target erupt with power. This may also lower the target’s Sp. Def stat.",
    "tr68": "The user stimulates its brain by thinking bad thoughts. This sharply raises the user’s Sp. Atk stat.",
    "tr69": "The user focuses its willpower to its head and attacks the target. This may also make the target flinch.",
    "tr70": "The user gathers all its light energy and releases it all at once. This may also lower the target’s Sp. Def stat.",
    "tr71": "The user whips up a storm of leaves around the target. The attack’s recoil harshly lowers the user’s Sp. Atk stat.",
    "tr72": "The user violently whirls its vines, tentacles, or the like to harshly lash the target.",
    "tr73": "The user shoots filthy garbage at the target to attack. This may also poison the target.",
    "tr74": "The user slams the target with its steel-hard head. This may also make the target flinch.",
    "tr75": "The user stabs the target from below with sharpened stones. Critical hits land more easily.",
    "tr76": "The user lays a trap of levitating stones around the opposing team. The trap hurts opposing Pokémon that switch into battle.",
    "tr77": "The user snares the target with grass and trips it. The heavier the target, the greater the move’s power.",
    "tr78": "The user strikes everything around it by swamping the area with a giant sludge wave. This may also poison those hit.",
    "tr79": "The user slams into the target with its heavy body. The more the user outweighs the target, the greater the move’s power.",
    "tr80": "The user hurls an electric orb at the target. The faster the user is than the target, the greater the move’s power.",
    "tr81": "The user turns the target’s power against it. The higher the target’s Attack stat, the greater the damage it deals.",
    "tr82": "The user attacks the target with stored power. The more the user’s stats are raised, the greater the move’s power.",
    "tr83": "The user teleports using a strange power and switches places with one of its allies.",
    "tr84": "The user shoots boiling hot water at its target. This may also leave the target with a burn.",
    "tr85": "The user is roused, and its Attack and Sp. Atk stats increase.",
    "tr86": "The user shrouds itself in electricity and smashes into its target. This also damages the user a little.",
    "tr87": "The user crashes into its target while rotating its body like a drill. Critical hits land more easily.",
    "tr88": "The user slams its target with its flame-covered body. The more the user outweighs the target, the greater the move’s power.",
    "tr89": "The user attacks by wrapping its opponent in a fierce wind that flies up into the sky. This may also confuse the target.",
    "tr90": "The user plays rough with the target and attacks it. This may also lower the target’s Attack stat.",
    "tr91": "Opposing Pokémon are drenched in an odd poisonous liquid. This lowers the Attack, Sp. Atk, and Speed stats of a poisoned target.",
    "tr92": "The user damages opposing Pokémon by emitting a powerful flash.",
    "tr93": "The user swings both arms and hits the target. The target’s stat changes don’t affect this attack’s damage.",
    "tr94": "The user fiercely attacks the target using its entire body.",
    "tr95": "The user attacks the target’s throat, and the resultant suffering prevents the target from using moves that emit sound for two turns.",
    "tr96": "The user attacks the enemy with a pollen puff that explodes. If the target is an ally, it gives the ally a pollen puff that restores its HP instead.",
    "tr97": "The user bites the target with its psychic capabilities. This can also destroy Light Screen and Reflect.",
    "tr98": "The user slams into the target using a full-force blast of water. This may also lower the target’s Defense stat.",
    "tr99": "The user attacks by slamming its body into the target. The higher the user’s Defense, the more damage it can inflict on the target.",
    "crackedpot": "A peculiar teapot that can make a certain species of Pokémon evolve. It may be cracked, but tea poured from it is delicious.",
    "chippedpot": "A peculiar teapot that can make a certain species of Pokémon evolve. It may be chipped, but tea poured from it is delicious.",
    "galaricacuff": "A cuff made from woven-together Galarica Twigs. Giving it to Galarian Slowpoke makes the Pokémon very happy.",
    "galaricawreath": "A wreath made from woven-together Galarica Twigs. Placing it on the head of a Galarian Slowpoke makes the Pokémon very happy."
  };

  // Build once from the local data. Preserve IDs and the original analysis objects.
  function gatherNames() {
    const pretty = id => id.replace(/(^|-)([a-z])/g, (_, sep, c) => sep + c.toUpperCase());
    const egg = window.EGGPATH_DATA;
    if (egg) {
      [...egg.species, ...(egg.forms || []), ...Object.values(egg.moves)].forEach(p => named.set(p.zh, p.en));
      Object.entries(egg.eggGroupsZh).forEach(([en, zh]) => named.set(zh, en));
    }
    if (window.AC3_DATA) AC3_DATA.roster.forEach(p => named.set(p.zh, pretty(p.en)));
    if (window.VisualDex?.hasTable?.('pokemon_species_names')) {
      const names = VisualDex.table('pokemon_species_names');
      const en = new Map(names.filter(p => +p.local_language_id === 9).map(p => [p.pokemon_species_id, p.name]));
      names.filter(p => +p.local_language_id === 4 && en.has(p.pokemon_species_id))
        .forEach(p => named.set(p.name, en.get(p.pokemon_species_id)));
    }
    const engine = window.AC9Scenario;
    if (engine) {
      const {G, C} = engine;
      AC9_DATA.roster.forEach(p => named.set(p.name, G.species.get(C.toID(p.en))?.name || pretty(p.en)));
      Object.values(AC9_DATA.moves).forEach(m => named.set(m.name, G.moves.get(C.toID(m.en))?.name || pretty(m.en)));
      for (const a of G.abilities) {
        const info = engine.abilityInfo(a.name);
        named.set(info.name, a.name);
        if (hasChinese.test(info.description)) termLookup.set(info.description, info.detail || 'No English ability description available.');
      }
      for (const item of engine.items) {
        if (!item.id) continue;
        const info = engine.itemEffect(item.id);
        named.set(item.name, item.en);
        if (hasChinese.test(info.description)) termLookup.set(info.description, info.detail || itemText[item.id] || 'No effect data available. Sword/Shield legality is unconfirmed.');
      }
    }
    // Longest match wins so 火 does not split a name like 噴火龍.
    const keys = new Set([...named.keys(), ...termLookup.keys()]);
    namePattern = new RegExp([...keys].filter(k => hasChinese.test(k))
      .sort((a,b) => b.length - a.length).map(escapeRegex).join('|'), 'g');
  }

  function translate(s) {
    if (typeof s === 'string') s = s.replaceAll('roseli-berry', 'Roseli Berry');
    if (typeof s !== 'string' || !hasChinese.test(s)) return s;
    var left = s.match(/^\s*/)[0];
    var right = s.match(/\s*$/)[0];
    var raw = s.trim();
    if (window.VisualDex?.hasTable && raw.includes(' · ')) {
      const [species, form] = raw.split(' · ');
      if (named.has(species) && form.startsWith(named.get(species))) return left + form + right;
    }
    if (termLookup.has(raw)) return left + termLookup.get(raw) + right;
    if (named.has(raw)) return left + named.get(raw) + right;
    var t = raw;
    // Context-sensitive, number-bearing UI messages (do not alter underlying model values).
    t = t.replace(/第\s*(\d+)\s*回合內/g, 'By turn $1')
      .replace(/(\d+) 回合內擊倒/g, 'KO by turn $1');
    t = t.replace(/第\s*(\d+)\s*\/\s*(\d+)\s*頁/g, 'Page $1 / $2');
    t = t.replace(/符合\s*([\d,]+)\s*\/\s*([\d,]+)\s*筆\s*·\s*每頁最多\s*(\d+)\s*筆/g, '$1 / $2 results · up to $3 per page');
    t = t.replace(/已載入\s*([\d,]+)\s*隻寶可夢（([\d,]+)\s*個資料列／型態）；資料為本機 PokéAPI 快照。/g, 'Loaded $1 Pokémon ($2 records/forms) from local PokéAPI data.');
    t = t.replace(/符合條件：([\d,]+)\s*隻/g, 'Matches: $1 Pokémon');
    t = t.replace(/（框選範圍內\s*([\d,]+)\s*隻）/g, ' ($1 within brush)');
    t = t.replace(/第\s*(\d+)\s*格/g, 'slot $1');
    t = t.replace(/第\s*(\d+)\s*回合/g, 'turn $1');
    t = t.replace(/（色違）/g, ' (shiny)');
    t = t.replace(/（篩選外）/g, ' (outside filters)');
    t = t.replace(/（預覽）/g, ' (preview)');
    t = t.replace(/孵出 1 顆 (.+?) 蛋即可（子代性別不限）/g, 'Hatch one $1 egg (either sex).')
      .replace(/期望 ([\d.]+) 顆 (.+?) 蛋（取得雄性）＋ 1 顆 (.+?) 蛋/, 'Expected: $1 $2 eggs for a male, plus one $3 egg.')
      .replace(/\b1 次/g, '1 step')
      .replace(/\b2 次/g, '2 steps')
      .replace(/危險 (\d+→\d+) · 打點 (\d+→\d+)/g, 'Risk $1 · STAB $2')
      .replace(/ 等 (\d+) 隻/g, ' ($1 total)')
      .replace(/找到 (\d+) 隻，點選加入／移出比較（最多 3 隻）/, '$1 results. Click to toggle comparison (up to 3).')
      .replace(/([\d,]+) 條合法路徑/g, '$1 legal paths')
      .replace(/(\d+) 隻(?!寶可夢)/g, '$1 Pokémon')
      .replace(/([\d¼½]+) 倍/g, '$1×')
      .replace(/(\d+) 回合擊倒率/g, '$1-turn KO chance')
      .replace(/(.+) 的目標蛋招式$/, 'Target egg move for $1')
      .replace(/《劍／盾》/g, 'Sword/Shield');
    t = t.replace(namePattern, (key, offset, input) => {
      const before = input[offset - 1] || '';
      const after = input[offset + key.length] || '';
      const word = named.get(key) || termLookup.get(key);
      return (/[a-z\d]/i.test(before) ? ' ' : '') + word + (/[一-鿿a-z\d]/i.test(after) ? ' ' : '');
    });

    t = t.replace(/「([^」]*)」/g, '“$1”').replace(/（([^）]*)）/g, ' ($1)').replace(/／/g, ' / ').replace(/、/g, ', ').replace(/；/g, '; ').replace(/：/g, ': ').replace(/。/g, '.').replace(/，/g, ', ').replace(/　/g, ' ').replace(/％/g, '%');
    return left + t.replace(/ +([,.):;])/g, '$1').replace(/ {2,}/g, ' ').trim() + right;
  }

  function skip(n) {
    var p = n && n.parentElement;
    if (!p) return true;
    if (skipParents.test(p.tagName) || p.closest('[data-vd-i18n-ignore], [contenteditable="true"], .vd-lang-switch')) return true;
    // Without value="...", changing <option> text could silently alter the option's form value.
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) return true;
    return false;
  }
  function textNode(node) {
    if (skip(node)) return;
    var val = node.nodeValue;
    if (!val || (!hasChinese.test(val) && !val.includes('roseli-berry') && !textRecords.has(node))) return;
    var state = textRecords.get(node);
    if (!state || val !== state.rendered) state = { source: val, rendered: val };
    const parent = node.parentElement;
    let next = state.source;
    if (current === 'en') {
      // AC9 already provides bilingual option labels, including natures and items.
      const option = window.AC9Scenario && parent.tagName === 'OPTION'
        && state.source.match(/^(（目前）)?.+? \/ ([^一-鿿]+)$/);
      next = option ? (option[1] ? '(current) ' : '') + (named.get(state.source.split(' / ')[0]) || option[2])
        : translate(state.source);
    }
    if (val !== next) node.nodeValue = next;
    state.rendered = next;
    textRecords.set(node, state);
  }
  var attrs = ['title', 'aria-label', 'aria-description', 'placeholder', 'alt'];
  function attributes(el) {
    if (!el || el.nodeType !== 1 || el.closest('[data-vd-i18n-ignore], .vd-lang-switch')) return;
    var state = attributeRecords.get(el) || {};
    attrs.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var val = el.getAttribute(a);
      var rec = state[a];
      if (!rec || val !== rec.rendered) rec = { source: val, rendered: val };
      var next = current === 'en' ? translate(rec.source) : rec.source;
      if (val !== next) el.setAttribute(a, next);
      rec.rendered = next;
      state[a] = rec;
    });
    attributeRecords.set(el, state);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { textNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) attributes(root);
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    while (tw.nextNode()) {
      var n = tw.currentNode;
      if (n.nodeType === 3) textNode(n);
      else attributes(n);
    }
  }
  function watch() {
    if (observer && document.body) observer.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:attrs});
  }
  function scan(root) {
    if (observer) observer.disconnect();
    walk(root || document.body);
    watch();
  }
  function setLanguage(lang) {
    current = lang === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(STORE_KEY, current); } catch (_) {}
    document.documentElement.lang = current === 'en' ? 'en' : 'zh-Hant';
    document.querySelectorAll('.vd-lang-switch button').forEach(function (btn) {
      var active = btn.dataset.lang === current;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('active', active);
    });
    if (location.protocol === 'file:') {
      // file: storage may be isolated by path. Carry the preference on local navigation.
      document.querySelectorAll('a[href]').forEach(a => {
        const url = new URL(a.href);
        if (url.protocol !== 'file:' || !/index\.html$/i.test(url.pathname) || a.getAttribute('href').startsWith('#')) return;
        url.searchParams.set('vdlang', current);
        a.href = url.href;
      });
      const here = new URL(location.href);
      if (here.searchParams.has('vdlang')) {
        here.searchParams.delete('vdlang');
        try { history.replaceState(history.state, '', here); } catch (_) {}
      }
    }
    document.title = current === 'en' ? translate(originalTitle) : originalTitle;
    scan();
    document.dispatchEvent(new CustomEvent('visualdex:language', {detail:{language:current}}));
  }
  function switcher() {
    var css = document.createElement('style');
    css.textContent = '.vd-lang-switch{display:inline-flex;align-items:center;gap:2px;padding:3px;background:#eaf4f0;border:1px solid #a1c9ba;border-radius:10px;flex-shrink:0;margin-left:8px;vertical-align:middle;white-space:nowrap}.vd-lang-switch button{appearance:none;min-width:39px;padding:7px 8px;border:0;border-radius:7px;font:700 12px/1.2 system-ui,"Microsoft JhengHei",sans-serif;letter-spacing:0;color:#276457;background:transparent;cursor:pointer}.vd-lang-switch button.active{color:white;background:#246f5c;box-shadow:0 2px 5px #0002}.vd-lang-switch button:hover:not(.active){background:#d8ece3}.vd-lang-switch button:focus-visible{outline:3px solid #78bb99;outline-offset:2px}@media(max-width:700px){.vd-lang-switch{margin-left:3px}.vd-lang-switch button{min-width:34px;padding:6px 5px}}';
    css.textContent += `
      html:lang(en) .tile-text span:last-child, html:lang(en) #detail-en, html:lang(en) .egg-alias {display:none}
      #pcp svg {overflow:visible}
      header nav, header.topbar, .nav-actions {flex-wrap:wrap}
      html:lang(en) .topbar {height:auto}
      html:lang(en) .topbar button {white-space:normal}
      html:lang(en) .topbar .tabs button {padding:10px}
      html:lang(en) .tooltip {max-width:min(420px,90vw);overflow-wrap:anywhere}
      @media(max-width:1200px) {
        .topbar:has(.tabs) .vd-lang-switch {order:-1}
        .layout .filter-grid, .layout .compare-grid {grid-template-columns:repeat(2,minmax(0,1fr))}
      }
      @media(max-width:760px) {
        .layout, .layout .filter-grid, .layout .compare-grid {grid-template-columns:minmax(0,1fr)}
        .layout .axis-pickers {flex-wrap:wrap}
        .layout .roles {min-width:0}
      }
    `;
    document.head.appendChild(css);
    var holder = document.createElement('div');
    holder.className = 'vd-lang-switch';
    holder.setAttribute('role', 'group');
    holder.setAttribute('aria-label', 'Language / 語言');
    holder.setAttribute('data-vd-i18n-ignore', '');
    [['zh','中文'],['en','EN']].forEach(function (pair) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.lang = pair[0];
      btn.textContent = pair[1];
      btn.title = pair[0] === 'en' ? 'Switch to English' : '切換成繁體中文';
      btn.addEventListener('click', function () { setLanguage(pair[0]); });
      holder.appendChild(btn);
    });
    var h = document.querySelector('header .nav-actions') || document.querySelector('header .site-header-inner nav') || document.querySelector('header.topbar') || document.querySelector('header .nav-shell') || document.querySelector('header');
    if (h) h.appendChild(holder);
    else { holder.style.cssText='position:fixed;right:12px;top:10px;z-index:99999'; document.body.appendChild(holder); }
  }
  function init() {
    if (!document.body) return;
    gatherNames();
    switcher();
    observer = new MutationObserver(function (records) {
      if (current !== 'en') return; // Original Chinese is already correct in default mode.
      observer.disconnect();

      var roots = new Set();
      records.forEach(function (m) {
        if (m.type === 'characterData') roots.add(m.target);
        else if (m.type === 'attributes') roots.add(m.target);
        else m.addedNodes.forEach(function (n) { roots.add(n); });
      });
      roots.forEach(walk);
      watch();
    });
    setLanguage(current);
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      try {
        const saved = localStorage.getItem(STORE_KEY);
        if (saved && saved !== current) setLanguage(saved);
      } catch (_) {}
    });
    // AC5 builds its datalist from embedded data during DOMContentLoaded.
    // Revisit afterwards so name translation also handles subsequent generated tooltips.
    window.addEventListener('load', function () { if (current === 'en') scan(); }, {once:true});
  }
  window.VisualDexI18n = {
    get language() { return current; },
    setLanguage: setLanguage,
    translate: translate,
    refresh: function () { scan(); },
    untranslated: function () {
      if (current !== 'en') return [];
      var out = [];
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      while (w.nextNode()) if (!skip(w.currentNode) && hasChinese.test(w.currentNode.nodeValue || '')) out.push(w.currentNode.nodeValue.trim());
      return Array.from(new Set(out)).filter(Boolean);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
