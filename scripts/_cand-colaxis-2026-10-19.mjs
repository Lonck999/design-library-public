#!/usr/bin/env node
/* 2026-10-19 候選站實測：新維度「表格的欄寬與表頭由表格機制決定，不是用 div 重做一個表」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   G-170：改問「capture 側有真實訊號、而 bundle 側是 0」的軸。
 *   bash scripts/_gap2-2026-10-19.sh（65 bundle / 76 capture）AA 組：
 *     col / colgroup 選擇器      bundle=2   capture=371  ← 🔴 幾乎真空且量最大
 *     border-spacing             bundle=2   capture=181  ← 🔴 幾乎真空
 *     empty-cells                bundle=0   capture=115  ← 🔴 真空缺
 *     table-layout               bundle=0   capture=69   ← 🔴 真空缺
 *     position:sticky 在 th/thead bundle=0  capture=14   ← 🔴 真空缺
 *   對照組 line-height 579 / border-radius 633 證明尺沒壞。
 *   ⚠️ 同組 border-collapse b=20 / caption-side b=5 **不是**缺口
 *      ⇒ 本庫碰過表格的「外觀」，沒碰過表格的「版面機制」。
 *
 * ── 🔴 與 data-dense 兩份的分界（G-22，這維度最容易被判重複）──
 *   `status.mjs` 的 data-dense 定義是：
 *     「表格優先、語意角色間距、密度可切換、邊框分層」
 *   既有兩份：console-grid（cloudscape）＝**兩條平行間距尺標 ＋ 局部密度切換**
 *             patternfly 系                ＝資料密集 token
 *   🔴 那兩份問的是「**格子裡的留白與邊框**」（密度 ＝ 視覺節奏）。
 *   🔴 本維度問的是「**欄寬是誰算出來的、表頭怎麼留在畫面上**」：
 *        table-layout: fixed ⇒ 欄寬由第一列與 <col> 決定，不看內容
 *        table-layout: auto  ⇒ 瀏覽器讀完整份內容再分配（內容多就會撐爆）
 *        <colgroup>/<col>    ⇒ 欄的樣式掛在「欄」這個軸上，而 CSS 選擇器
 *                              本來只能選「列」與「格」—— 🔴 這是 col 元素
 *                              唯一無替代做法的能力
 *        position:sticky 在 th ⇒ 表頭固定**不需要**把表格拆成兩個 table
 *   ⇒ 它取代的是「用 div + grid 重做一個假表格」那整套做法
 *      （而假表格會失去 UA 的欄寬演算法、也失去螢幕閱讀器的行列關係）
 *
 * ── 要找的是（軸） ──
 *   ①欄寬演算法選擇    table-layout: fixed|auto **刻意宣告**
 *                      🔴 核心。取代的是 JS 量完內容再設 width
 *   ②欄為樣式單位      <colgroup> / <col> 選擇器（CSS 或 HTML 皆算）
 *                      🔴 核心且最能分辨真假：**真的把表格當表格用的人才會寫**
 *   ③表頭固定          position: sticky 在 th / thead
 *                      🔴 核心。取代的是「複製一份表頭浮在上面」的 JS
 *   ④空格與格線模型    empty-cells / border-spacing / border-collapse: separate
 *                      配套：separate 模型才有 border-spacing，collapse 下無效
 *   ⑤欄位對齊          text-align 在 col 上（🔴 實際無效，常見誤解）
 *                      配套：驗「哪些屬性真的能掛在 col 上」—— 只有
 *                      width / background / border / visibility: collapse 四個
 *
 * ── 排除（❌不算） ──
 *   - 🔴 只有 border-collapse: collapse（本庫 bundle 側已 20 處，不是缺口）
 *   - 🔴 整個站用 div + role="table" 做假表格（那正是本維度要取代的做法）
 *     ⇒ 列為負向訊號，會扣分
 *   - 🔴 命中全部來自 utility／建置 hash（本輪在 posthog 踩過）
 *   - 🔴 只在示範碼 <code>/<pre> 裡出現（G-34，單獨計數不計入核心）
 *   - 🔴 CSS 全在 offsite 網域（G-7 第一方要求）
 *
 * 遵循 G-7 / G-14 / G-20 / G-22 / G-34 / G-71 / G-143 / G-170
 *
 * 用法：node scripts/_cand-colaxis-2026-10-19.mjs <url> [...]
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

function selectorsWithDecl(css, re) {
  const out = new Set();
  const rx = /([^{}@]+)\{([^{}]*)\}/g; let m;
  while ((m = rx.exec(css))) {
    if (re.test(m[2])) out.add(m[1].trim().replace(/\s+/g, " ").slice(0, 140));
  }
  return out;
}
function selectorsMatching(css, re) {
  const out = new Set();
  const rx = /([^{}@]+)\{([^{}]*)\}/g; let m;
  while ((m = rx.exec(css))) {
    const s = m[1].trim().replace(/\s+/g, " ");
    if (re.test(s)) out.add(s.slice(0, 140));
  }
  return out;
}
const isUtility = (s) => /\\:/.test(s) || /\\\[/.test(s) || /\.(framer|svelte)-[a-z0-9]{5,}/i.test(s);

async function scan(url) {
  const r = { url, ok: false };
  let html, finalUrl;
  try { ({ text: html, finalUrl } = await get(url)); }
  catch (e) { r.err = String(e.message || e); return r; }
  r.finalUrl = finalUrl;

  /* ── HTML 側：真的有表格嗎、還是 div 假表格 ── */
  r.tableTags = n(html, /<table\b/gi);
  r.colgroupTags = n(html, /<colgroup\b/gi);
  r.colTags = n(html, /<col\b(?!group)/gi);
  r.thTags = n(html, /<th\b/gi);
  /* 🔴 負向訊號：div 假表格（正是本維度要取代的做法） */
  r.fakeTable = n(html, /role=["']?(table|row|cell|columnheader|rowgroup)/gi);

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
  /* 🔴 量測器自檢（G-9） */
  r.instrumentOk = r.cssBytes > 2000;

  /* 示範碼隔離（G-34） */
  const demo = (html.match(/<(pre|code)[\s\S]{0,4000}?<\/\1>/gi) || []).join("\n");
  r.demo = n(demo, /table-layout/g) + n(demo, /colgroup/g) + n(demo, /empty-cells/g);

  /* ① 欄寬演算法 */
  r.tlFixed = n(css, /table-layout\s*:\s*fixed/g);
  r.tlAuto = n(css, /table-layout\s*:\s*auto/g);
  const tlSels = [...selectorsWithDecl(css, /table-layout\s*:/)];
  r.tlSel = tlSels.filter((s) => !isUtility(s)).length;

  /* ② 欄為樣式單位（CSS 選擇器 ＋ HTML 元素兩邊都算） */
  const colSels = [...selectorsMatching(css, /\b(colgroup|col)\b(?![a-z-])/)];
  r.colSel = colSels.filter((s) => !isUtility(s)).length;
  r.colSample = colSels.filter((s) => !isUtility(s)).slice(0, 3);

  /* ③ 表頭固定 */
  r.stickyTh = n(css, /(th|thead)[^{}]{0,60}\{[^{}]{0,260}position\s*:\s*sticky/g);
  const stickySels = [...selectorsWithDecl(css, /position\s*:\s*sticky/)]
    .filter((s) => /\b(th|thead|tr|table)\b/.test(s));
  r.stickyThSel = stickySels.length;

  /* ④ 格線模型 */
  r.emptyCells = n(css, /empty-cells\s*:/g);
  r.borderSpacing = n(css, /border-spacing\s*:/g);
  r.separate = n(css, /border-collapse\s*:\s*separate/g);
  r.collapse = n(css, /border-collapse\s*:\s*collapse/g);

  /* ⑤ visibility: collapse（col 上唯一的隱藏機制） */
  r.visCollapse = n(css, /visibility\s*:\s*collapse/g);

  /* 核心分：①②③ 以相異選擇器／元素數計權 */
  r.core = r.tlSel * 3 + r.colSel * 3 + Math.min(r.colgroupTags, 10) * 2 +
           r.stickyThSel * 3 + (r.emptyCells ? 2 : 0);
  r.axes = [r.tlSel, r.colSel + r.colgroupTags, r.stickyThSel].filter((x) => x > 0).length;
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) {
  console.error("用法：node scripts/_cand-colaxis-2026-10-19.mjs <url> [...]");
  process.exit(2);
}

const rows = [];
for (const u of urls) {
  const r = await scan(u);
  rows.push(r);
  if (!r.ok) { console.log(`✗ ${u}  ${r.err}`); continue; }
  console.log(
    `${r.core >= 12 && r.axes >= 2 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(26)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.axes}/3  ` +
    `tl=${r.tlFixed}fix/${r.tlAuto}auto/${r.tlSel}選  ` +
    `col=${r.colSel}選+${r.colgroupTags}cg/${r.colTags}col  ` +
    `stickyTh=${r.stickyThSel}  ` +
    `ec=${r.emptyCells} bs=${r.borderSpacing} sep=${r.separate}  ` +
    `<table>=${r.tableTags} fake=${r.fakeTable}  ` +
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
  if (r.axes < 2) f.push("❌ 核心軸只命中 1 個（＝單點修補不是系統）");
  if (r.tableTags === 0) f.push("🔴 HTML 裡沒有 <table> ⇒ 這個維度在這站不存在");
  if (r.fakeTable > r.tableTags * 3 && r.fakeTable > 6)
    f.push(`🔴 div 假表格 ${r.fakeTable} 處 vs <table> ${r.tableTags} ⇒ 正是本維度要取代的做法`);
  if (r.cssOffsite > r.cssFirstParty) f.push("⚠ CSS 多為 offsite（G-7）");
  console.log(`${String(r.core).padStart(4)}  ${host.padEnd(26)} ${f.join("； ") || "✓ 無扣分訊號"}`);
  if (r.colSample?.length) console.log(`      col 樣本：${r.colSample.join(" ｜ ")}`);
}
