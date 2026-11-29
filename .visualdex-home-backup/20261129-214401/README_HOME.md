# Pokémon VisualDex — 四人專題入口首頁

這是根據先前 **VisualDex Starter V2 / AC9 原型 v1** 建立的首頁整合版本。

## 入口與頁面

- `index.html`：新的 **VisualDex 總入口**。直接雙擊即可使用；可從首頁進入四大主題、瀏覽精選寶可夢、開啟／關閉背景音樂。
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

## 迷你圖鑑

- 首頁內建 13 隻精選寶可夢，包含名稱、英文名、編號、屬性與六項種族值。
- 支援文字搜尋、屬性篩選、點擊選擇、普通／色違切換。
- 圖片位置沿用 Starter V2：`assets/images/pokemon/{id}.png`，色違為 `assets/images/pokemon/shiny/{id}.png`。
- 沒有圖片時會優雅降級成圖形占位，不會阻止頁面使用。
- **不是全部寶可夢的完整圖鑑。** 若未來希望顯示全國圖鑑，可以從 `data/generated/pokemon-data.js` 的本機預處理結果擴充。

## BGM

- 預設不自動播放。按右上角「播放 BGM」後，使用 Web Audio API 播放此專題原創的短版環境電子旋律；切換頁面或隱藏分頁時會停止。
- 若你們有**自行創作、授權可用的**本機音樂，可以把 MP3 放在 `assets/audio/my-bgm.mp3`，然後把 `js/home-config.js` 的 `licensedBgmPath` 設成這個路徑，即可改為播放本機音檔並循環。
- **不要直接上傳受著作權保護的寶可夢遊戲原聲 BGM，除非你擁有適當使用許可。**
- 行動裝置／瀏覽器常會限制自動播放，本設計以使用者點擊播放符合限制。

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
