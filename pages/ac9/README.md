# AC9 — Gen 8 6v6 單打與攜帶物分析

瀏覽 `pages/ac9/index.html`（或從首頁 AC9 進入）。不需網路或安裝套件。

1. 開啟頁面即開始預設 6v6 對戰；直接點選招式或換人。AI 自動選最大預期傷害的攻擊，對手倒下後自動替換；我方倒下後選一位存活成員替換，不消耗回合。
2. 道具分析連動當前出場成員、雙方 HP 及所選預覽招式。各道具使用同一組 32 個種子試算下一回合，顯示對手淨減 HP、我方回合末 HP、傷害區間、速度與擊倒機率；不是整場勝率。假設替換只作用於試算，不修改正在進行的對戰。可選擇以比較道具重新開戰。
3. 觀察全隊 HP 與事件紀錄；不再有獨立的單一情境分析區。
4. 想更換隊伍時展開「編輯隊伍」，一次編輯一位成員（雙方各六位、1–4 種不重複攻擊招式與道具），或還原預設。種子也可在這裡設定。

## 規則邊界

教學近似，非 Pokémon Showdown 或正式 Gen 8 引擎。所有成員 Lv.50、IV31、EV0、中性性格。實作 STAB、屬性克制與免疫、基礎命中、16 檔傷害、速度（同速隨機）、道具修正／回復／反傷／一次性道具及講究鎖招。沒有招式優先度、PP、變化招式、特性、天氣、場地、狀態、暴擊、極巨化、招式副作用或完整合法性檢查；多段／蓄力等招式均以單次直接傷害近似。可重複物種與道具。切換不觸發額外效果。

正式引擎研究：[Showdown BattleStream](https://github.com/smogon/pokemon-showdown/blob/master/sim/SIMULATOR.md) 提供 Node.js 的戰鬥串流接口。要完整整合，仍需新增 Node 服務或驗證可用的瀏覽器封裝、雙方 request/choice 協定映射、隊伍合法性和部署流程。為維持既有靜態離線架構，本次未引入該依賴。

## 本機資料與測試

`data/ac9-data.js` 來自 PokéAPI Sword/Shield 快照；`data/ac9-demo.js` 為示範資料。從專案根目錄執行 `python pages/ac9/tools/build_ac9_data.py` 可重新產生 AC9 快照，不修改共享資料。

`node --test pages/ac9/tools/battle.test.js` 執行引擎回歸測試。

可選擇執行 `node pages/ac9/tools/browser-smoke.js [Chrome執行檔路徑]` 驗證瀏覽器互動及手機寬度；預設使用 Windows 的 Chrome 安裝路徑。
