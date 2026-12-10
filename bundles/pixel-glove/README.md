# Pixel Glove

> 游標也是設計系統的一部分 —— 那就每個角色都要畫，而且要讓人關得掉。

拆解自 [NES.css](https://api.example.com/NES.css/)（MIT，擷取 2026-12-10）。風格分類 **`cursor-drawn`** —— **新分類第 1 份（1/2）**。capture／system slug `nes-cursor`，設計說明在 `systems/nes-cursor/DESIGN.md`。

## 四個角色、一個檔

| 角色 token | 圖 | 熱點 | 退回 | 誰拿到 |
|---|---|---|---|---|
| `--pg-cursor-default` | 手套（NES.css 原圖）| 2 0 | `default` | 頁面（`html`）、圖片 |
| `--pg-cursor-pointer` | 指尖（NES.css 原圖）| 14 0 | `pointer` | `a[href]`、`button`、`select`、`summary`、radio／checkbox 的整個 label |
| `--pg-cursor-text` | 像素 I 字（本份新畫）| 15 16 | `text` | 段落、標題、表格格、label、legend、文字欄位 |
| `--pg-cursor-not-allowed` | 禁止牌（本份新畫）| 16 16 | `not-allowed` | `:disabled`、`[aria-disabled=true]`、含 disabled input 的 label |

```css
/* tokens/cursor.css —— 生成檔（scripts/_pg-cursors-2026-12-10.py），全 bundle 唯一寫 cursor: 的地方 */
:root {
  --pg-cursor-pointer: image-set(url("data:…hand.png") 1x, url("data:…user@example.com") 2x) 14 0, pointer;
  /* …其他三個同形 */
}
:root[data-cursor="system"] { --pg-cursor-pointer: pointer; /* … */ }      /* 使用者關掉 */
@media (forced-colors: active) { :root { --pg-cursor-pointer: pointer; /* … */ } }
:where(a[href], button, select, …) { cursor: var(--pg-cursor-pointer); }   /* 角色指派只在這裡 */
```

- **熱點從像素算**，不手打：手套＝x+y 最小的不透明點；指尖＝最上面一列不透明點的中間（算出來 14，＝原站手寫值）；I 字／禁止＝外框中心
- **2x＝1x 最近鄰放大**（逐點相同，像素風不內插）；兩種都 base64 內嵌（第一次 hover 不會閃系統游標）
- **退回值＝同一個角色**：圖載不到時，可按的仍是 pointer、字仍是 text（原站一律 `auto`／`pointer`）
- **使用者能關掉**：頁首開關寫 `html[data-cursor="system"]`、記在 `localStorage['pg-cursor']`；forced-colors 自動退回 —— OS 的放大／反白游標才會生效

原站 NES.css：`html{cursor:url(手套),auto}` ＋ 六個元件各寫一次 `url(指尖) 14 0,pointer`。只畫了兩張 ⇒ 文字欄位是系統 I 字、`.is-disabled` 是系統 not-allowed（一頁兩套畫風）；29 個段落、35 個標題、12 格表格都是手套（I 字消失）；手套沒寫熱點（0 0 是透明像素）；只有 1x；沒有關掉的方法。（`scripts/_nc-orig-2026-12-10.mjs`）

## 檔案

| 檔 | 內容 |
|---|---|
| `styles.css` | 入口：fonts → schemes → cursor（不分層）→ components（`@layer pg-components`）|
| `tokens/fonts.css` | Press Start 2P（SIL OFL 1.1，latin woff2，與 pixel-quest 同一份）|
| `tokens/schemes.css` | NES.css 原色；四色鈕字改墨色（原站白字 1.92～3.11）、連結改 `#006BB3`（原站 bootstrap 殘留 `#007BFF` 3.98）|
| `tokens/cursor.css` | 🔴 生成檔：四個游標 token、關掉／高對比的關鍵字版、角色指派、`--pg-hot-*`（游標表畫熱點框用）|
| `components/site.css` | 頁首、容器（`.pg-box`、`--dark`）、按鈕（像素圓角 border-image ＋ 右下內陰影）、表單、游標表、token 表；**0 條 cursor** |
| `components/components.bundle.js` | 只有「畫的游標」開關（寫 `data-cursor`、`aria-pressed`、localStorage）|
| `assets/cursors/` | 四張 1x／2x PNG ＋ `hotspots.json`（熱點、md5、來源）＋ `LICENSE-NES.css.txt`（手套、指尖兩張的 MIT 授權全文）|
| `assets/fonts/` | Press Start 2P woff2 ＋ `OFL-Press-Start-2P.txt` |
| `examples/ui-kit.html` | 開關、游標表（3 倍＋熱點框）、按鈕 7 種、表單（含 disabled 欄位／radio）、深色容器、token 表 |

## 驗證

```bash
python3 scripts/_pg-cursors-2026-12-10.py      # 重新產生游標與 tokens/cursor.css（印出新畫兩張的 ASCII）
node scripts/_pg-claims-2026-12-10.mjs         # 主張 28 條（A 原始碼／I 像素與熱點／R computed 角色／O 開關／F 高對比／C 對比／W 390）
node scripts/_pg-negctl-2026-12-10.mjs         # 負向控制 11 個（scratch 副本植入；repo md5 前後相同）
node scripts/_nc-orig-2026-12-10.mjs           # 原站實測
```

- 主張 28/28；負向控制 11/11（含原站的錯 `orig-no-text`／`orig-no-hotspot`／`orig-auto-fallback`／`orig-disabled-hand`，對照組 `control-comment`）
- 第一輪：主張 4 條紅（R1／O2／F1 同一個原因：游標表的圖繼承了 li 的 I 字 ⇒ 補「圖片與媒體＝預設」；A3 把 `dataset.cursor` 當成寫游標 ⇒ 預期寫錯）；負向控制 6/11（4 個預期少寫、1 個替換命中兩次）—— 見 G-238
- `verify.mjs nes-cursor` 全綠（色彩 2/2、主色 5/5、排版 4/4、圓角、特徵 4/4）—— ⚠ verify **不量游標**，游標只有上面的主張在量
- check-bundles／verify-fonts／verify-forced-colors（按鈕 8/8、焦點 8/8）過；audit-render default／light 0，dark 輪 2 條是工具把 `.pg-box--dark` 套到 `<html>` 造成的假紅（KNOWN-ISSUES 12-10）

## 預覽圖

`assets/preview-ui-kit.png`（整頁）、`preview-cursor-set.png`（游標表那一屏）、`preview-form.png`、`preview-phone-390.png`、`preview-forced-colors.png`。
⚠ **截圖裡沒有滑鼠游標**（CDP 截不到）—— 游標長什麼樣只能看游標表（同一份 PNG 放大 3 倍）。

## 已知限制

- 🔴 **游標「畫出來」的樣子沒量**：CDP 截圖不含游標；DPR 2 下 Chrome 有沒有真的選 2x 圖、macOS 游標放大設定下會不會被忽略，都沒驗。只量了 computed 值與 PNG 本身
- **只量 Chrome 158**：`image-set()` 當 cursor 值在 Safari／Firefox 的支援沒量（`CSS.supports` 只在 Chrome 跑過）；不支援時整條宣告失效 ⇒ 會繼承父層游標，不是退回關鍵字
- **32px 游標**：大尺寸游標在瀏覽器有限制（我印象中 Chrome 對 >32px 的游標在某些位置會退回系統游標 —— **沒查證**）；本份剛好 32，沒試更大的
- 禁止牌第一版看不出形狀（看圖第二意見），已改成「黑圓幣上的白禁止記號」；第二意見仍說「斜線偏粗、遠看像一團黑」—— 沒再改
- 文字角色給整個段落框（行尾空白處也是 I 字），不是瀏覽器 `auto` 那種「只在字上」
- 原站另有 `.nes-pointer`（任何元素加 class 就變指尖）—— 本份刻意不提供：要指尖就用會被按的元素
- 看圖靠 `claude -p` 兩次（第一次抓到頁首蓋住錨點、禁止牌看不出來、390 表格被切 —— 已修前兩項，表格改成標示可橫捲的區域）；第一次說「深色容器標題只露上半」，量像素上下半都有白字 ⇒ 沒採納
