# AC3 隊伍屬性互補與弱點分析（Gen 8 劍／盾）

## 檔案
- `pages/ac3/index.html`、`ac3.css`、`ac3.js`：AC3 頁面
- `data/generated/ac3-data.js`：AC3 專用的小資料檔（約 100 KB），已預先產生
- `scripts/build_ac3_data.py`：從 `pokemon-data.js` 重新產生上面那個檔案（`python scripts/build_ac3_data.py`）

## 接上首頁
在 `js/home-config.js` 的 AC3 那一行改成：

```javascript
status: 'ready', href: 'pages/ac3/index.html'
```

## 畫面
- **組建隊伍**：搜尋（中文／英文／圖鑑編號），最多 6 隻；「⇄ 換」指定要替換的位置
- **指標**：曝險分數、危險屬性（≥3 隻怕）、無人抵抗、本系打點
- **View A 弱點熱圖**：隊員 × 攻擊屬性，紅＝怕、藍＝抗
- **View B 全隊弱點總表**：一格＝一隻隊員，往上怕、往下抗，可依危險程度排序
- **View C 本系攻擊打點**：每種防守屬性有幾隻能用本系招式打 2 倍
- **What-if 替換建議（分析元件）**：試放每種屬性組合，依曝險分數排序；滑過預覽、點選後挑寶可夢

## 連動
- 點屬性（熱圖欄標、B／C 的欄）→ 三張圖一起標示該屬性
- 點隊員（熱圖列、隊伍卡片）→ 三張圖只突顯這隻
- 滑過替換建議 → 熱圖、B、C、指標一起預覽

## 和其他模組共用隊伍
- 隊伍存在網址 `#team=130,823,...`（pokemon_id），也存在 `localStorage` 的 `visualdex.team`
- 其他頁面可以用 `pages/ac3/index.html#team=<id,id,...>` 直接把隊伍帶進來
- 變更隊伍時會呼叫 `VisualDex.setState({team})`

## 尚未處理
特性（飄浮等）、極巨化、實際招式配置、種族值與速度；圖片需各自執行 `python scripts/setup.py --images-only`。
