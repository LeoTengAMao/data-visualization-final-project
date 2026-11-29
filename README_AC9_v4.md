# VisualDex AC9 v4 — 多情境攜帶物戰術決策與風險分析

本版沿用 V3 首頁和原本四張 D3 視覺化，將 AC9 的「六隻硬編碼示例」換成預處理後的寶可夢資料。

## 使用者操作

1. 用中文、英文或圖鑑編號搜尋我方寶可夢及對手（只顯示 `sword-shield` 有學習招式紀錄的型態）。
2. 選擇攻擊招式、對手招式；調整攻擊 EV、速度 EV、HP、回合數。
3. 選擇 11 種道具比較傷害、擊倒估算、速度、HP、跨對手熱力圖及 Pareto 非支配解。
4. 點擊熱力圖格子切換對手與道具，重新觀察結論。

## 資料流程

`data/generated/pokemon-data.js` (原有 PokéAPI CSV 快照) → `scripts/build_ac9_data.py` → `data/generated/ac9-data.js` → `ac9.html`。

資料預處理按照 PokéAPI `version_groups.identifier == sword-shield` 與 `pokemon_moves.version_group_id` 篩選 Gen8 學習招式紀錄，選出每隻前 48 種依威力與命中排序的攻擊招式供介面比較。原始資料不會被修改。這不代表某個招式在特定對戰規則下「合法可用」，因為轉移、特殊型態、能力與部分招式細節尚未完全檢查。

`assets/images/pokemon/<pokemon_id>.png` / `assets/images/items/<identifier>.png` 皆讀取本機檔。未下載時有簡易圖示退路。

AC9 的 BGM 使用首頁的 `js/home-config.js` 設定、Loop 播放；每個頁面都會嘗試自動播放，但首次有聲自動播放可能被 Chrome / Edge 阻擋。

## 重要限制

- **不是精確的 Gen8 對戰計算器**：傷害為簡化公式及 16 個粗略傷害檔；未處理部分遊戲內整數取整、招式特殊威力、天氣、特性、道具互動、雙打、優先度、場地效果、能力階級及狀態異常。
- 11 種道具為 Showdown 規則人工整理過的示範集合，沒有宣稱所有道具都被自動轉換。特殊道具如氣勢披帶、文柚果與凸凸頭盔僅模擬常見觸發情境。
- 只允許從 Gen8 `sword-shield` 學習招式清單找到的寶可夢型態；Gen9 專屬物種不會套用 Gen8 規則。
- 跨對手比較採當前所選對手 + 其他 5 個代表性情境，**不是所有對手的平均**，可在介面修改目前對手。
- 未模擬 EV 總 510 上限、個體值選擇、性格加成、特性效果或真正的戰鬥回合事件。正確性以來源資料與限制標示為準。

資料來源：[PokéAPI CSV](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv)、[PokéAPI Sprites](https://github.com/PokeAPI/sprites)、[Pokémon Showdown Items](https://github.com/smogon/pokemon-showdown/blob/master/data/items.ts)。
