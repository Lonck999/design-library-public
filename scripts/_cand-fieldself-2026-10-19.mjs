#!/usr/bin/env node
/* 2026-10-19 候選站實測：新維度「輸入欄位自己回報狀態與尺寸，不用 JS 量」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   承 G-170：改問「capture 側有真實訊號、而 bundle 側是 0」的軸。
 *   bash scripts/_gap-2026-10-19.sh（65 bundle / 76 capture）R 組：
 *     :placeholder-shown  bundle=0  capture=105  ← 🔴 真空缺且量最大
 *     :autofill           bundle=0  capture=65   ← 🔴 真空缺
 *     field-sizing        bundle=1  capture=9    ← 幾乎真空（僅 transit-sequence 1 處）
 *   對照組 line-height 579 / border-radius 633 證明尺沒壞。
 *
 * ── 🔴 為什麼不選今晚量更大的那兩組（誠實記下，免得下次重走）──
 *   V 組 `[data-state]` b=1 c=635、`[aria-expanded]` b=1 c=294 量更大，
 *   **但那不是維度缺口，只是屬性覆蓋缺口** ——
 *   同一組裡 `[aria-disabled]` bundle=36、`[aria-current]` 17、`[aria-selected]` 14，
 *   ⇒ 本庫**早就在教「樣式掛在無障礙屬性上」**，再做一份只是換個屬性名。
 *   T 組（svh/lvh/dvh ＋ env(safe-area)）b=0 c=114/68 看起來也是真空缺，
 *   實測 20 站（`_cand-viewport-2026-10-19.mjs`）最高 core 只有 6
 *   （whatpwacando.today），且 art.yale.edu 的 core=33 來自**既有且已否決**的站
 *   ⇒ 記入 BACKLOG 留缺，不硬湊。
 *
 * ── 與既有 bundle 的分界（G-22，這維度非常容易撞，必讀）──
 *   🔴 全庫已有三份碰「表單」，問的都不是「欄位自己量自己」：
 *     verdant-form   form-stateful    → 驗證**狀態**的視覺（:user-invalid 類）
 *     radix-input    input-capability → **輸入裝置**能力（pointer/hover 查詢）
 *     pointer-branch input-capability → 同上，第 2 份
 *   🔴 本維度問的是「**欄位的尺寸與填寫狀態由誰回報**」：
 *      欄位該多高（由內容算）、裡面現在是不是空的、值是不是瀏覽器塞的。
 *      那是「量測與回報」，不是「驗證對錯」也不是「使用者拿什麼在點」。
 *   ⚠️ 特別注意 `form-stateful` 的既有排除條款：
 *      2026-09-28 判定「作者手設 aria-invalid ＝ 把 class 換成屬性」不符該分類。
 *      🔴 本維度**不受那條影響**，因為 :placeholder-shown / :autofill / field-sizing
 *      都是 **UA 自己算出來的**，作者無法手設 —— 那正是分界線。
 *
 * ── 要找的是（軸） ──
 *   ①欄位自己長高        field-sizing: content
 *                        🔴 核心。取代的是那段到處在抄的 JS：
 *                           el.style.height='auto'; el.style.height=el.scrollHeight+'px'
 *                           （每次 input 事件跑一次，且會打斷 undo 堆疊）
 *   ②空／非空由 UA 判斷  :placeholder-shown
 *                        🔴 核心。取代的是浮動標籤的 JS：
 *                           input.addEventListener('input', e =>
 *                             label.classList.toggle('float', e.target.value !== ''))
 *                        ⚠️ 它與 `:empty` 不同：input 永遠沒有子節點
 *   ③瀏覽器塞的值        :autofill（含 :-webkit-autofill）
 *                        🔴 核心。取代不了 —— **沒有任何 JS 方法可靠偵測自動填入**
 *                           （值變了但不發 input 事件），所以這條是 CSS 獨有能力
 *   ④欄位外觀歸零        appearance: none ＋ ::file-selector-button
 *                        配套：接手 UA 外觀之後要自己補焦點環
 *   ⑤UA 算出的其他狀態    :user-valid / :user-invalid / :in-range / :out-of-range
 *                        配套（⚠️ 這一軸屬 form-stateful，只當佐證不計入核心）
 *
 * ── 排除（❌不算） ──
 *   - 🔴 只有 `::placeholder` 改顏色（那是**佔位字的樣式**，不是「空不空」的狀態）
 *     ⇒ 本庫 bundle 側已有 39 處，不是缺口，列為對照組
 *   - 🔴 只有 `:-webkit-autofill` 而沒有標準 `:autofill`（＝只修 Chrome 黃底的
 *     單點 hack，不是把它當狀態）⇒ 兩者分開計數
 *   - 🔴 `:placeholder-shown` 只出現在一兩個選擇器（＝某個搜尋框的特例）
 *     ⇒ 要看它出現在**幾個相異選擇器**上
 *   - 🔴 同時存在 JS 的 scrollHeight 自動長高（那代表它**不信任** UA 量測，
 *     正是本維度要取代的做法）⇒ 負向訊號，扣分
 *   - 🔴 只在示範碼 <code>/<pre> 裡出現（G-34，單獨計數不計入核心）
 *   - 🔴 CSS 全在 offsite 網域（G-7 第一方要求）
 *   - 🔴 選擇器是建置工具 hash（.framer-xxx / .svelte-xxx）⇒ G-143 已有否決記錄
 *
 * 遵循 G-7 / G-14 / G-20 / G-22 / G-34 / G-71 / G-143 / G-170
 *
 * 用法：node scripts/_cand-fieldself-2026-10-19.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/140.0 Safari/537.36";

async function get(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "*/*", "accept-language": "en,zh-TW" },
      redirect: "follow", signal: ac.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { text: await r.text(), finalUrl: r.url };
  } finally { clearTimeout(t); }
}

const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const n = (t, re) => (t.match(re) || []).length;

/* 🔴 數「相異選擇器」而不是「宣告次數」：
 *   `input:placeholder-shown + label, textarea:placeholder-shown + label`
 *   是一個元件，但 grep 會數成 2。 */
function selectorsMatching(css, re) {
  const out = new Set();
  const rx = /([^{}@]+)\{([^{}]*)\}/g;
  let m;
  while ((m = rx.exec(css))) {
    const sel = m[1].trim().replace(/\s+/g, " ");
    if (re.test(sel)) out.add(sel.slice(0, 140));
  }
  return out;
}
function selectorsWithDecl(css, re) {
  const out = new Set();
  const rx = /([^{}@]+)\{([^{}]*)\}/g;
  let m;
  while ((m = rx.exec(css))) {
    if (re.test(m[2])) out.add(m[1].trim().replace(/\s+/g, " ").slice(0, 140));
  }
  return out;
}

async function scan(url) {
  const r = { url, ok: false };
  let html, finalUrl;
  try { ({ text: html, finalUrl } = await get(url)); }
  catch (e) { r.err = String(e.message || e); return r; }
  r.finalUrl = finalUrl;

  /* 🔴 負向訊號：JS 自己量高度做自動長高（不信任 UA） */
  r.jsGrowHack = n(html, /scrollHeight/g);

  const origin = new URL(finalUrl).origin;
  const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
    .map((t) => /href=["']([^"']+)["']/i.exec(t[0])?.[1]).filter(Boolean)
    .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } })
    .filter(Boolean);
  r.cssTotal = hrefs.length;
  const first = hrefs.filter((h) => new URL(h).origin === origin);
  r.cssFirstParty = first.length;
  r.cssOffsite = hrefs.length - first.length;

  let css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n");
  for (const h of first.slice(0, 16)) {
    try { css += "\n" + (await get(h, 15000)).text; } catch { /* 單支失敗不致命 */ }
  }
  css = mask(css);
  r.cssBytes = css.length;
  /* 🔴 量測器自檢：抓不到 CSS 時不可回報「這個站沒有」（G-9 精神） */
  r.instrumentOk = r.cssBytes > 2000;

  /* 示範碼隔離（G-34） */
  const demo = (html.match(/<(pre|code)[\s\S]{0,4000}?<\/\1>/gi) || []).join("\n");
  r.demo =
    n(demo, /field-sizing/g) + n(demo, /:placeholder-shown/g) + n(demo, /:autofill/g);

  /* ① 欄位自己長高 */
  r.fieldSizingDecl = n(css, /field-sizing\s*:\s*content/g);
  r.fieldSizingSel = selectorsWithDecl(css, /field-sizing\s*:\s*content/).size;

  /* ② 空／非空由 UA 判斷 */
  r.phShownSel = selectorsMatching(css, /:placeholder-shown/).size;
  r.phShownDecl = n(css, /:placeholder-shown/g);

  /* ③ 瀏覽器塞的值（標準與 webkit 前綴分開數） */
  r.autofillStd = n(css, /:autofill\b/g);
  r.autofillWk = n(css, /:-webkit-autofill\b/g);
  r.autofillSel = selectorsMatching(css, /:(-webkit-)?autofill\b/).size;

  /* ④ 外觀歸零 */
  r.appearanceNone = n(css, /appearance\s*:\s*none/g);
  r.fileBtn = n(css, /::file-selector-button/g);

  /* ⑤ 佐證（不計入核心，屬 form-stateful） */
  r.userValid = n(css, /:user-(in)?valid\b/g);
  r.inRange = n(css, /:(in|out-of)-range\b/g);

  /* 對照組：只改佔位字顏色（本庫已有 39 處，不是缺口） */
  r.placeholderStyle = n(css, /::(-webkit-input-|-moz-)?placeholder\b/g);

  /* 核心分：三個核心軸各以「相異選擇器數」計權，擴散比次數重要 */
  r.core = r.fieldSizingSel * 3 + r.phShownSel * 2 + r.autofillSel * 2;
  r.spread = [r.fieldSizingSel, r.phShownSel, r.autofillSel].filter((x) => x > 0).length;
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) {
  console.error("用法：node scripts/_cand-fieldself-2026-10-19.mjs <url> [...]");
  process.exit(2);
}

const rows = [];
for (const u of urls) {
  const r = await scan(u);
  rows.push(r);
  if (!r.ok) { console.log(`✗ ${u}  ${r.err}`); continue; }
  console.log(
    `${r.core >= 10 && r.spread >= 2 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(28)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.spread}/3  ` +
    `fs=${r.fieldSizingDecl}/${r.fieldSizingSel}選  ` +
    `ph=${r.phShownDecl}/${r.phShownSel}選  ` +
    `af=${r.autofillStd}std+${r.autofillWk}wk/${r.autofillSel}選  ` +
    `app=${r.appearanceNone} file=${r.fileBtn} uv=${r.userValid}  ` +
    `css=${r.cssFirstParty}/${r.cssTotal} ${Math.round(r.cssBytes / 1024)}KB` +
    (r.demo ? `  (示範碼 ${r.demo})` : "") +
    (r.instrumentOk ? "" : "  🔴量測器抓不到CSS")
  );
}

console.log("\n=== 排名（core 由高到低）===");
for (const r of rows.filter((x) => x.ok).sort((a, b) => b.core - a.core).slice(0, 14)) {
  const host = new URL(r.finalUrl).host;
  const f = [];
  if (!r.instrumentOk) f.push("🔴 量測器抓不到 CSS ⇒ 這個 0 不可當成「沒有」");
  if (r.spread < 2) f.push("❌ 核心軸只命中 1 個（＝單點修補不是系統）");
  if (r.autofillStd === 0 && r.autofillWk > 0) f.push("⚠ 只有 webkit 前綴（修 Chrome 黃底的 hack）");
  if (r.jsGrowHack > 0) f.push(`⚠ JS scrollHeight ${r.jsGrowHack} 處（不信任 UA 量測）`);
  if (r.cssOffsite > r.cssFirstParty) f.push("⚠ CSS 多為 offsite（G-7）");
  console.log(`${String(r.core).padStart(4)}  ${host.padEnd(28)} ${f.join("； ") || "✓ 無扣分訊號"}`);
}
