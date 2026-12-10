# design-library — Agent 指引

> 🔴 **這份是索引與紅線，不是教學。** 完整流程在 [`README.md`](README.md)（393 行）。
>
> 動手前的最小動作：**跑 `node scripts/status.mjs` 看現況**，不要憑印象。
>
> 2026-09-11 建立。建立的理由：`AGENT-LESSONS.md` 有 **3,263 行**、
> `KNOWN-ISSUES.md` **2,275 行** —— 那兩份不可能被通讀，
> 而它們裡面有「不知道就會做錯」的東西。這份負責把入口指出來。

分支 `main`。scripts 用 Node（`.mjs`），不是 Python。

---

## 🔴 改任何 spawn Chrome 的腳本前必讀

`spawn(CHROME)` 的腳本共 **55 支，沒有共用模組** —— 每支都有一份
CDP class 的複本。2026-09-17 之前**沒有一支裝 exit handler**
（`close()` 只在 `finally` 裡，而 **node 被殺時 `finally` 不會跑**），
於是逾時／重啟／Ctrl-C 都留下永生的 headless Chrome，**完全靜默** ——
發現時已累積 75 個行程、最久活了 12 天。

✅ **只有 `capture.mjs` 修好了**（`#hook()` ＋ 冪等 `close()` ＋ 真的刪 profile）。
🔴 **改其他 11 支可重複使用的腳本時，照 `capture.mjs` 的模式補上**：

```bash
node _verify-cdp-cleanup.mjs      # 25/25，五種結束方式都驗
bash _inject-cdp-cleanup.sh       # 反向：植入 5 種 bug 必須抓到
```

⚠️ 掛 `#hook()` 要在 `spawn` 的**下一行**，不是啟動成功之後 ——
等待迴圈最長 25 秒，**中途逾時正是最容易洩漏的窗口**。
🔴 SIGINT handler **必須自己 `process.exit()`**，否則裝了反而讓 Ctrl-C 失效。

系統層還有一道 `~/.hermes/scripts/headless_chrome_reaper.py`（每日 06:00）
撿 SIGKILL 那種救不了的情況 —— **但它只是保險，不該當成正常路徑**。
完整經過 `grep "55 支 spawn Chrome" KNOWN-ISSUES.md`。

---

## 🔴 動手前一定要做的三件事

### 1. 先跑 `status.mjs`，不要憑印象判斷現況

```bash
cd ~/AIAgent/design-library/scripts
node status.mjs              # 四階段流轉 + 下一步該跑什麼
node status.mjs --quota      # 只看風格配額缺口
```

它掃的是**實際檔案**，不信任 `catalog` 旗標。

⚠️ **報表的詞彙不足會讓你得出錯誤結論** —— 曾因 `stage` 只有四級，
把 7 份 `reference`/`rejected`/`scratch` 資產一起算成「9 站待拆」，
**實際只有 2 站**。現在看 `meta.json` 的 `lifecycle` 欄位。

### 2. 🔴 選新站前，先讀既有 bundle 的 README

**那些 README 就是選站紀錄，裡面寫了哪些站被否決過、為什麼。**

**踩雷（G-96，2026-09-11）**：`fluid-intrinsic` 缺 1，我選了 `utopia.fyi`
—— 它是 Utopia 流體尺標的官方站，「當然會用 clamp」是非常合理的推測。
抓下來實測：`clamp() = 0`、`@container = 0`、`container-type = 0`。
🔴 **而 `fluid-measure` 的 README 在 2026-09-08 就否決過同一站**，我沒讀就重抓。

### 3. 🔴 交付新 bundle 前，先給截圖讓 Lonck 選再往下做

**風格桶是客觀的、好不好看是他的，而他只能看圖回答。**

**踩雷（2026-09-10）**：`campus-bulletin`（yale-art）技術全合格、已打包，
一句「太醜」整份作廢。否決說明已寫進 `captures/yale-art/meta.json` 的 `note`，
⚠️ **勿當成「拆解失敗」重拆**。

✅ **2026-09-11 補上「為什麼醜」的語言**：`UX-CHECKLIST.md` 新增
「交付前第二問：這個設計是**選擇**還是**預設值**？」
（源自 `anthropics/skills` 的 `frontend-design`，175,781★ 官方 repo）。

🔴 核心判準一句話：
> **換一個完全不同的題目，我是不是還會做出一模一樣的東西？**
> 會 → 那是預設值，不是設計。

⚠️ **這不取代給截圖** —— 好不好看仍然只有他能回答。
但交付前我至少能先自檢五種「AI 生成感」的落點
（暖奶油＋陶土 `#D97757`、近黑＋酸綠、broadsheet、SaaS 卡片組、模板套件），
🔴 其中 **broadsheet 直接對上本庫 `editorial` 桶**（`aeon`、`longreads`）。

---

## 🔴 四個會靜默失敗的地方

### A. 量測值可能是假象，不要直接寫進 DESIGN.md

| 假象 | 真相 | 代號 |
|---|---|---|
| `effectiveBackground` 判成紅色，`persistence: 7/7` | 那是 `position: sticky; bottom: 0` 的揭露式頁尾，**7 個取樣點每點都掃到** | G-97 |
| 間距基數「信心 0.1」 | extract 在 px 空間找 GCD，而該站尺標全是 `clamp(rem)` | G-97 |
| 第三方元件的樣式 | 會冒充成設計系統的特徵（Cookie banner、嵌入式播放器） | G-88 / G-90 |
| 漸層色不見了 | `extract.mjs` 只收 `backgroundColor`，`linear-gradient` 的色階**不會進 palette** | README |

🔴 **寫 DESIGN.md 前務必檢查 `draft.json` 的 `signature.css.gradients`。**
有假象就用 `bgOverride` / `inkOverride` 聲明處理，**並附理由**。

### B. `verify.mjs` 的 frontmatter 解析器把所有值存成字串

`parseFrontMatter` 是手寫的簡化 YAML。

```js
if (fm.frozen === true)   // ❌ 永遠 false（實際是字串 "true"）
if (fm.frozen)            // ❌ 字串 "false" 是 truthy
```

🔴 **同一件事常有多份獨立實作** —— 修解析前先
`grep -n "function parse" scripts/*.mjs`。

### C. 「樣式有生效」不等於「規則可列舉」（G-98）

`sheet.cssRules` 在 `file://` 下會擲 `SecurityError`，被 `try/catch` 吞掉後
就變成「這份 CSS 沒有規則」—— 畫面明明有套用，數出來卻是 0。

⚠️ 驗證腳本數不到東西時，**先確認是真的沒有，還是被例外吞掉**。

### D. 降階降到「同一個值」等於沒降，而且不會報錯（G-99）

容器查詢寫了降階規則，但降到的那個 token 跟原本算出來是同一個值 ——
**CSS 不會報錯，畫面也看不出來**，只有量兩個斷點的實際值才發現。

🔴 **宣稱「這個 bundle 有響應式降階」之前，量兩端的實際 px。**

---

## 🔴 刪檔與臨時檔

**踩雷（G-92，2026-09-10）**：`rm -rf captures/*-probe` 吃掉了 9/05 就存在、
且標著 `frozen: true` 的 `am-btn-probe`（靠 git 還原）。

- **刪除一律明確列舉**，`rm -rf` 刪對與刪錯的輸出**完全一樣**（都沒輸出）
- 臨時檔用 `_tmp-` 前綴，**不要用 `probe` / `test` / `tmp`** —— 那些會跟正式資料撞名
  （`probe-all.mjs` 產的是正式資產，`lifecycle: scratch` 才是臨時的）

## 🔴 capture 預設凍結

`meta.json` 的 `frozen: true` 擋住重抓，避免靜默覆蓋 bundle 依據的基準。

**這個庫收藏的是「某個時間點的設計」，不是「當下的網站」。**
verify 的問句是「這份 bundle 符合**它自己那份 capture** 嗎？」，
不是「符合現在的原站嗎？」。

```bash
node scripts/capture.mjs <url> --slug x --style y --dry-run   # 看現況，不寫檔
```

真的要換基準 → 理由記進 `meta.updateLog`，永遠查得到。

---

## 夜間自動化

- cron `666e4a7f0ae4`，每天 **03:00**（🔴 重啟 gateway 避開這個時段）
- 階段性寫 `.last-auto-run.json`（`scripts/handoff.mjs`）
- 早上 09:35 由 `~/.hermes/scripts/design_bundle_push.py` 推播
- 補推積欠：`~/.hermes/scripts/design_bundle_manual_push.py --all`

⚠️ **bundle 體積不是健康指標** —— CJK 字型 200+ subset、拉丁十幾個、
`.no-webfonts` 零字型，三種都正常。曾用「< 1MB = 不完整」誤報 6 份健康的。

## 動效

**GSAP 可用**（全部免費含前付費外掛、商用免費、AI 產碼明文允許；
唯一禁止＝做視覺化動畫編輯器競爭 Webflow）。
🔴 **GSAP 不會自動尊重 `prefers-reduced-motion`，必須用 `gsap.matchMedia` 包。**

**Annnimate 不可用**（付費、條款禁「轉售為競爭性元件庫」＝正好是我們）。

bundle 動效採三層降級：`motion.tokens.css` / `motion.css` / 選配 JS。

---

## 驗「像不像」≠ 驗「好不好用」

`verify.mjs` 量的是**重現度**（色彩 ΔE、字級差、圓角、污染）。
⚠️ **它完全不驗可用性** —— 一個 bundle 可以 ΔE 全綠，
同時按鈕小到手機點不到、`:focus-visible` 根本沒寫。

**交付前另外跑 [`UX-CHECKLIST.md`](UX-CHECKLIST.md)**（10 個面向，最小版 5 題）。

🔴 **那是人工清單，刻意不做成腳本** ——
「選項是不是太多」沒有閾值，硬做只會產生一個**永遠報 0 的檢查**，
而 0 正是我期待的數字，所以永遠不會被懷疑。

## 檔案導覽

| 檔案 | 行數 | 什麼時候讀 |
|---|---|---|
| [`README.md`](README.md) | 393 | **完整流程與指令**，動手前讀 |
| [`AGENT-LESSONS.md`](AGENT-LESSONS.md) | 3,263 | 🔴 **不要通讀**。`grep` 關鍵字，或看最後幾條 G-9x |
| [`KNOWN-ISSUES.md`](KNOWN-ISSUES.md) | 2,382 | 同上，遇到具體症狀時 `grep` |
| [`UX-CHECKLIST.md`](UX-CHECKLIST.md) | 141 | 交付 bundle 前 |
| [`BACKLOG.md`](BACKLOG.md) | 159 | 想知道還有什麼沒做 |
| [`REBUILD-BRIEF.md`](REBUILD-BRIEF.md) | 149 | 要重建某份資產時 |

🔴 **新教訓寫進 `AGENT-LESSONS.md` 時先確認編號沒撞**
（曾新增 G-78 但檔案裡已有 G-78）：

```bash
grep -oE "^## G-[0-9]+" AGENT-LESSONS.md | tail -3
```
