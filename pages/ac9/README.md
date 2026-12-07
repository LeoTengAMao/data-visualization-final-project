# AC9 — Gen 8 6v6 單打與攜帶物分析

瀏覽 `pages/ac9/index.html`（或從首頁 AC9 進入）。不需網路或安裝套件。

1. 設定雙方各六位成員，每位選 1–4 種不重複的有威力攻擊招式與道具。
2. 使用種子開始對戰。每回合可選攻擊、換人；對方可手動控制或自動選最大預期傷害的攻擊。倒下後必須替換，替換不算一回合。
3. 觀察全隊 HP、事件紀錄；比較我方第一位道具可執行每個道具 20 場同種子配對實驗。每場最多 100 回合，未結束另列，不計為平手或勝利。比較為簡單 AI 的結果，無法代表真實勝率。
4. 原有四張單一情境的 D3 互動圖保留在下方。

## 規則邊界

教學近似，非 Pokémon Showdown 或正式 Gen 8 引擎。所有成員 Lv.50、IV31、EV0、中性性格。實作 STAB、屬性克制與免疫、基礎命中、16 檔傷害、速度（同速隨機）、道具修正／回復／反傷／一次性道具及講究鎖招。沒有招式優先度、PP、變化招式、特性、天氣、場地、狀態、暴擊、極巨化、招式副作用或完整合法性檢查；多段／蓄力等招式均以單次直接傷害近似。可重複物種與道具。切換不觸發額外效果。

正式引擎研究：[Showdown BattleStream](https://github.com/smogon/pokemon-showdown/blob/master/sim/SIMULATOR.md) 提供 Node.js 的戰鬥串流接口。要完整整合，仍需新增 Node 服務或驗證可用的瀏覽器封裝、雙方 request/choice 協定映射、隊伍合法性和部署流程。為維持既有靜態離線架構，本次未引入該依賴。

## 本機資料與測試

`data/ac9-data.js` 來自 PokéAPI Sword/Shield 快照；`data/ac9-demo.js` 為示範資料。從專案根目錄執行 `python pages/ac9/tools/build_ac9_data.py` 可重新產生 AC9 快照，不修改共享資料。

`node --test pages/ac9/tools/battle.test.js` 執行引擎回歸測試。
