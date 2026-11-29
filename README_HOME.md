# Pokémon VisualDex — 四人專題入口首頁

這是根據先前 **VisualDex Starter V2 / AC9 原型 v1** 建立的首頁整合版本。

## 入口與頁面

- `index.html`：新的 **VisualDex 總入口**。直接雙擊即可使用；可從首頁進入四大主題、瀏覽本機 PokéAPI 全圖鑑、開啟／關閉背景音樂。
- `ac9.html`：原本 AC9「多情境攜帶物戰術決策與風險分析」頁面，從 `index.html` 的 AC9 卡片進入。
- `pages/placeholders/ac1.html`、`ac3.html`、`ac5.html`：組員網頁尚未接入時的導覽預留頁，不代表已完成功能。
- `starter-home.html`：保留較舊的資料讀取／種族值測試頁面；需要跑 `python scripts/setup.py` 才能完成 CSV / D3 v7 初始化。

## 四人頁面整合（很重要）

所有入口都在 `js/home-config.js`：

```javascript
{ id: 'AC3', title: '隊伍屬性互補與弱點分析',
  status: 'placeholder', href: 'pages/placeholders/ac3.html', ... }
```

組員提交自己的網頁後，先將他的完整網頁檔與相對資源放在適當資料夾，例如：

```text
pages/
  ac1/index.html
  ac3/index.html
  ac5/index.html
```

然後改為：

```javascript
status: 'ready', href: 'pages/ac3/index.html'
```

其他兩個組員照做即可。**路徑是相對於根目錄 `index.html`，不是相對於 `home-config.js`。**

整合時請避免不同組員共用全域的 DOM `id`、JavaScript 變數或不同版本 D3。獨立 HTML 頁面最安全：每人頁面自己的 D3 / CSS 在其頁面載入。不要把 D3 v3 與 D3 v7 在同一個 HTML 裡重複載入並覆蓋全域。

## 完整 PokéAPI 圖鑑（本版本新增）

- 首頁必須載入 `vendor/d3.min.js`（D3 v7）、`data/generated/pokemon-data.js`、`js/core/data.js`、`js/core/images.js`。這些是目前 GitHub 專案既有的離線資料／工具，不需要在瀏覽網站時呼叫網路 API。
- 預設顯示所有 `pokemon.csv` 中 `is_default=1` 的寶可夢；勾選「同時顯示特殊型態」後，可探索其他 `pokemon.id` 資料列，例如 Mega／地區型態。不同型態可能沒有立繪。
- 以中文／英文／資料庫 identifier／圖鑑編號搜尋、使用 18 種屬性篩選、每頁 24 筆分頁、普通／色違切換。`pokemon_species_names` 的繁中語言 ID 為 4，無中文名稱時顯示英文。
- 圖鑑顯示跨世代的本機 PokéAPI 快照；**不是**僅限第八世代合法寶可夢，某些歷史數值可能與該世代不同。若要做 Gen8 戰鬥分析，仍須按版本過濾。
- 依 `pokemon.id` 找本機立繪 `assets/images/pokemon/{id}.png` 與色違 `assets/images/pokemon/shiny/{id}.png`。圖片缺少時顯示 ID 占位圖，不會偷偷替換成其他型態。
- 圖片不存在時，執行 `python scripts/setup.py --images-only`；資料包不存在時，執行 `python scripts/setup.py`。資料打包可能達數十 MB，第一次載入請稍候。

## BGM 自動播放

- 網頁打開時會先**嘗試**播放 BGM，預設會循環；若 `js/home-config.js` 指定 `licensedBgmPath: 'assets/audio/bgm.mp3'`，使用該檔案，否則使用專題內建原創 Web Audio 音樂。
- **瀏覽器對有聲自動播放有權限限制**：首次進站一般可能無法無操作出聲。若受到限制，頁面底部會顯示「點一下開啟 BGM」，這是瀏覽器必須的正常行為，程式無法保證繞過。
- 設定 `autoplayBgm: false` 可以停用自動播放嘗試；即使原 `home-config.js` 沒有此欄位，預設也會嘗試自動播放。
- 預設音量 25%，離開／隱藏分頁會停止；可用頂端按鈕切換播放／暫停。
- 只能使用自行創作或已取得使用許可的 MP3，不要未授權公開遊戲原聲音樂。

## 離線與 XAMPP

從專案根目錄直接開啟 `index.html` 就能使用首頁、圖鑑、音樂與連結，不需要後端或網路。

你也可以啟用 XAMPP Apache，前往：

`http://localhost/Database_Theories/data-visualization-final-project/`

以上只在這個資料夾確實位於 `C:\xampp\htdocs\Database_Theories\data-visualization-final-project` 時適用。

## 專題資源與限制

- 首頁是原創的 UI 與原創音樂程式，不外連 CDN 或串流。
- AC9 延用先前的教學型簡化傷害估算，**不是完整第八世代對戰模擬器**。
- 圖鑑／寶可夢名稱、圖片及相關內容為非官方教學用途，版權歸原權利人。
- 目前 **未直接編輯你的 Windows 本機專案，也沒有進行 git commit、push**。
