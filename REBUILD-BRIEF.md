# 重建規格書（REBUILD-BRIEF）

> 2026-08-29 一次性任務：16 個 bundle 全部依新版擷取資料重建。
> **這份是重建者的唯一作業標準。動手前整份讀完。**

---

## 為什麼要重建

2026-08-28～29 修了擷取器的三個根因：

| # | 根因 | 影響 |
|---|---|---|
| 1 | **shadow DOM 穿透** | IBM 的 `<c4d-button>` 樣式在 shadow root，舊選擇器一個都不匹配 |
| 2 | **子元素疊層** | codedex 的像素風按鈕用三層 span，外殼永遠透明 |
| 3 | **第三方 widget 排除** | Marketo / TrustArc / geo modal 被當成原站設計寫進 token |

`probe-interactive` 同時大幅強化（全頁捲動、多層互動、hover 觸發、移除擋點擊的
覆蓋層），互動元件從 13 → 34 個。

**現有 16 個 bundle 全部建立在舊資料上，且四份 probe 的產出從未被用進任何一份。**

---

## 每個 bundle 的輸入

**唯一資料來源是 `/tmp/dossier/<bundle>.md`**，它濃縮了：

| 段落 | 來源檔 | 內容 |
|---|---|---|
| 1. 擷取健康度與實測值 | `meta.json` + `computed.json` | sampleHealth、色票、字級、按鈕/卡片實測、keyframes、hover 狀態、圓角分佈 |
| 2. 雙主題 | `theme-modes.json` | `dualTheme` 真假、兩套色票、切換機制 |
| 3. 斷點 | `responsive.json` | CSS 宣告的斷點 vs **實測會換版的**斷點 |
| 4. 內頁版面 | `page-patterns.json` | 各內頁的主容器寬、行寬、標題級距、二欄與否 |
| 5. 互動元件 | `interactive.json` | 陰影、圓角、動畫、z-index、進場效果 |

原始 JSON 在 `captures/<slug>/`，卷宗有截斷時回去讀原檔。

---

## 交付物（每個 bundle 四項，缺一不可）

### A. README 新增四個 probe 段落

**插在既有的「已知限制」之前**，標題固定用這四個（不要改名）：

```markdown
## 內頁版面規則（probe-pages 實測）
## 互動元件（probe-interactive 實測）
## 響應式斷點（probe-responsive 實測）
## 深淺主題（probe-theme 實測）
```

寫作要求：

- **每個數字都要能在卷宗裡找到出處。** 卷宗沒有的就不要寫。
- **「實測」兩個字只給量到的東西。** 推論就寫「推測」——
  G-7 最貴的一課就是拿推論冒充實測。
- probe 抓到 0 個時**照樣寫這一段**，寫明「已探測，結果為空」與卷宗的 `note`。
  「跑過但沒東西」是有效結果（G-9），留白等於下次還要再查一遍。
- 內頁版面段落要具體指出**內頁跟首頁哪裡不一樣**（這是 probe-pages 存在的理由）。
  例：GOV.UK 首頁 h1 64px 但所有內頁一律 48px。

### B. 對照表：舊敘述 vs 新資料

**只要 README／tokens 裡有任何一句與卷宗矛盾，就要改正並記錄。**

格式照 `bundles/carbon-enterprise/README.md` 第 283 行附近那張：

```markdown
## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | … | … | … |
```

- **沒有矛盾也要寫這一段**，內容寫「逐項比對後無矛盾，已核對的項目：…」。
  這樣下次才分得出「查過沒問題」與「根本沒查」。
- ⚠ **改值之前先查它在原站有沒有立足點**（G-8）。
  `#393939` 那次是「值對、指的對象錯」，直接刪掉會誤刪真實 token。

### C. 上游同步（G-8，最容易漏）

改正的錯誤若同時存在於 `systems/<slug>/DESIGN.md`，**必須一併改**。
否則下次從 DESIGN.md 重建，錯誤會原封不動回來，而且沒有任何訊號。

```bash
grep -rn "<錯誤的值>" .    # 動手前先列出全部受污染的檔案
# 改完再 grep 一次確認歸零
```

### D. tokens / CSS 的實質更新

probe 資料如果揭露了 bundle 缺少的東西，**要真的寫成 CSS，不是寫在註解裡**：

- `interactive.json` 有陰影/圓角/z-index/進場動畫 → 補進對應元件或 tokens
- `responsive.json` 的實測斷點與 bundle 現有斷點不同 → 對齊，或在 README 說明為何刻意不同
- `theme-modes.json` 的 `dualTheme: true` → 兩套色票要用原站實測值校對
- `dualTheme: false` → bundle 的深/淺色是**補的**，README 必須誠實標明
  「原站沒有，這是補的」＋「為什麼這樣補」

> 🔴 **不要在註解裡寫「如果需要可以這樣做」然後把色值列出來卻不實作。**
> 使用者拿到的是不能用的註解，不是能用的功能。

---

## 交付前檢查（G-7：內部一致 ≠ 來源正確）

### 先看來源乾不乾淨（程式驗不出來，只能用眼睛）

1. **`sampleHealth`**：按鈕 <5 或卡片 <3 → **停下來查，不要往下做**。
   查完的結論寫進 README 的「已知限制」，說明是「真的沒有」還是「抓不到」。
2. **抽到的 `cls`**：出現 `mkto` / `geo-` / `onetrust` / `truste_` / `intercom`
   → 資料是髒的，那筆不能用。
3. **打開 `captures/<slug>/viewport.png` 用眼睛看**：有沒有 modal、遮罩、聊天機器人。
4. **不要拿單一樣本做全稱推論。** 只有 1 個樣本就寫「1 個樣本」，不要寫「全部」。

### 再跑程式檢查（這些只驗內部一致性）

```bash
cd ~/AIAgent/design-library
node scripts/verify.mjs <slug>
cd systems/<slug> && npx -y @google/design.md lint DESIGN.md
node scripts/check-bundles.mjs --all
node scripts/verify-fonts.mjs <bundle>
node scripts/audit-render.mjs <bundle>
```

**全綠不代表做對了**——carbon-enterprise 那次三關全綠，
按鈕 token 卻全部來自 Marketo 表單。

---

## 硬性紀律

1. **一次做完一個 bundle。** 做到一半發現別的 bundle 有問題 → 記下來排隊，
   不要中途換題。
2. **不要為了「更好」偷改原站數字**（G-15）。數字照原站寫，意見寫成註記。
3. **改完一個就更新 `.rebuild-log.json`**，把它從 `pending` 移到 `rebuilt`。
4. **失敗就說失敗。** 卡住寫進 `KNOWN-ISSUES.md` 的 🔴 OPEN，不要靜默跳過。

## 合成 bundle 的特例

`marginalia` 沒有來源站（`organic-handdrawn` 四個候選站全部不合格，
手繪風的載體是圖片與 SVG，不是 CSS token）。
**四份 probe 資料不適用。** 它的重建職責是：確認自身完整
（雙主題可切換、RWD、`prefers-reduced-motion`、`:focus-visible`），
並在 README 誠實標明「無來源站、無 probe 資料」與原因。
