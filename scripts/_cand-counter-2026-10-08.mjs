#!/usr/bin/env node
/* 2026-10-08 候選站實測：新維度 I「符號與編號由 CSS 的計數器系統產生」
 *
 * ── 為什麼問這個維度（缺席維度量測：bash scripts/_gap-2026-10-08.sh）──
 *   59 bundle / 70 capture 裡：
 *     @counter-style      bundle=0   capture=1（vercel）
 *     symbols()           bundle=0   capture=0
 *     target-counter()    bundle=0   capture=0
 *     string-set          bundle=0   capture=0
 *     counters() 嵌套     bundle=1（latex-manuscript）capture=6
 *     ::marker            bundle=1（fluid-measure）  capture=55
 *   對照組 content 238/26826、line-height 520/10405 證明尺沒壞。
 *
 *   🔴 與既有 bundle 的分界（G-22：要說清楚跟前一份的分工）：
 *      latex-manuscript 已用 counter 做定理編號（counter-increment 7 處），
 *      但它用的是**內建 decimal** —— 問的是「編號要不要自動」。
 *      本維度問的是「**編號的符號系統本身是誰定義的**」：
 *      @counter-style 可以自訂符號集、後綴、範圍、負號、
 *      以及加法系統（additive-symbols，羅馬數字那種進位規則）。
 *      它取代的是「用 JS 產生編號文字」與「只能用 UA 內建那十幾種」。
 *
 * ── 要找的是（軸） ──
 *   ①自訂計數器系統      @counter-style <name> { system: cyclic|numeric|additive|extends }
 *                        🔴 核心。system: additive 最強（進位規則交給 CSS）
 *   ②符號集由作者給      symbols() 函式型 / symbols 描述符 / additive-symbols
 *   ③跨元素引用編號      target-counter() / target-text()（目錄頁碼）
 *                        🔴 無任何 CSS 以外等價做法（JS 算不了分頁後的頁碼）
 *   ④計數器的呈現層      ::marker（只有它能改 list item 的標記而不動結構）
 *                        counters() 嵌套（1.2.3 多層編號）
 *                        string-set + content: string()（running header）
 *
 * ── 排除（❌不算） ──
 *   - 只有 counter-increment + 內建 decimal（latex-manuscript 已佔）
 *   - 只有 list-style-type: upper-roman 這種**內建**關鍵字
 *     🔴 那是「挑一個 UA 給的」不是「定義一個」—— 本腳本把它列為對照組
 *   - 用 ::before content 寫死編號文字（那是手寫，正是本維度要取代的）
 *   - 🔴 只在示範碼裡出現（教學站假陽性，<code>/<pre> 單獨計數）
 *
 * 遵循 G-7 / G-14 / G-20 / G-34 / G-143（同 _cand-flow-2026-10-08.mjs 的註解）
 *
 * 用法：node scripts/_cand-counter-2026-10-08.mjs <url> [...]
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
const BAD = ["unset", "initial", "revert", "inherit", "revert-layer", "none", "auto"];
const n = (t, re) => (t.match(re) || []).length;

function declValues(t, prop) {
  const out = [];
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  for (const m of t.matchAll(re)) {
    const v = (m[1] ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    if (BAD.includes(v)) continue;
    out.push(v.slice(0, 44));
  }
  return out;
}

/* @counter-style 的名字與 system 逐一列出 —— 用來分辨「定義了幾套」與「用哪種系統」 */
function counterStyles(t) {
  const out = [];
  for (const m of t.matchAll(/@counter-style\s+([\w-]+)\s*\{([^}]*)\}/gi)) {
    const body = m[2].replace(/\s+/g, " ");
    const sys = (body.match(/system\s*:\s*([^;]+)/i) || [])[1]?.trim() || "(未寫=cyclic?)";
    const sym = (body.match(/(additive-symbols|symbols)\s*:\s*([^;]+)/i) || [])[2]?.trim() || "—";
    out.push(`${m[1]} { system: ${sys} ; symbols: ${sym.slice(0, 50)} }`);
  }
  return out;
}

const AXES = {
  "①自訂計數器系統": (t) => [
    ["@counter-style", n(t, /@counter-style\b/gi)],
    ["system:additive", n(t, /system\s*:\s*additive/gi)],
    ["system:numeric|cyclic|extends", n(t, /system\s*:\s*(numeric|cyclic|extends|alphabetic|symbolic|fixed)/gi)],
  ],
  "②符號集由作者給": (t) => [
    ["symbols(函式)", n(t, /\bsymbols\s*\(/gi)],
    ["additive-symbols", n(t, /additive-symbols\s*:/gi)],
    ["symbols描述符", n(t, /(?:^|[;{\s])symbols\s*:/gi)],
  ],
  "③跨元素引用編號": (t) => [
    ["target-counter(", n(t, /target-counter\s*\(/gi)],
    ["target-text(", n(t, /target-text\s*\(/gi)],
  ],
  "④計數器的呈現層": (t) => [
    ["::marker", n(t, /::marker\b/gi)],
    ["counters(嵌套", n(t, /\bcounters\s*\(/gi)],
    ["string-set", n(t, /string-set\s*:/gi)],
    ["content:string(", n(t, /content\s*:[^;}]*\bstring\s*\(/gi)],
  ],
};

/* 核心＝①②③（④是呈現層，單獨有它不構成本維度） */
const CORE = ["①", "②", "③"];

const OPP = (t) => [
  ["🔴內建list-style-type(對照)", declValues(t, "list-style-type").length],
  ["🔴counter-increment(latex已佔)", declValues(t, "counter-increment").length],
  ["🔴content(尺沒壞)", declValues(t, "content").length],
];

const rank = [];
for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((x) => (x[0].match(/href=["']([^"']+)["']/) || [])[1]).filter(Boolean)
      .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } })
      .filter(Boolean);

    let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n");
    let fp = css.length, off = 0;
    const offsite = [];
    for (const hh of [...new Set(hrefs)].slice(0, 25)) {
      const isOff = new URL(hh).origin !== origin;
      try {
        const s = (await get(hh)).text;
        css += "\n" + s;
        if (isOff) { offsite.push(new URL(hh).hostname); off += s.length; } else fp += s.length;
      } catch {}
    }
    const t = mask(css);

    /* G-34：示範碼單獨計數 */
    const demo = [...html.matchAll(/<(?:code|pre)[^>]*>([\s\S]*?)<\/(?:code|pre)>/gi)]
      .map((x) => x[1]).join("\n");
    const demoHits = n(demo, /@counter-style/gi) + n(demo, /symbols\s*\(/gi) +
                     n(demo, /target-counter/gi) + n(demo, /string-set/gi);

    console.log(`\n${"=".repeat(74)}\n${finalUrl}`);
    console.log(
      `CSS 第一方 ${(fp / 1024).toFixed(0)}KB / 外站 ${(off / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方")
    );

    let core = 0, axisHit = 0;
    for (const [axis, fn] of Object.entries(AXES)) {
      const rows = fn(t);
      const sum = rows.reduce((a, [, v]) => a + (Number(v) || 0), 0);
      if (sum) axisHit++;
      if (CORE.some((c) => axis.startsWith(c))) core += sum;
      console.log(`  ${axis.padEnd(18)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    const cs = counterStyles(t);
    if (cs.length) {
      console.log(`  ↳ @counter-style 逐一列出（${cs.length} 套）：`);
      cs.slice(0, 14).forEach((s, i) => console.log(`      ${i + 1}. @counter-style ${s}`));
    }
    console.log(`  ${"對照組".padEnd(18)} ${OPP(t).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  ${"示範碼(不算證據)".padEnd(18)} <code>/<pre> 內命中=${demoHits}`);
    console.log(`  → 🔴核心軸①②③合計=${core}  軸命中=${axisHit}/4  （示範碼 ${demoHits} 不計入）`);
    rank.push({ url: finalUrl, core, axisHit, demoHits, nStyles: cs.length, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, core: -1, axisHit: 0, demoHits: 0, nStyles: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 只看核心軸①②③；示範碼高而核心 0 ＝ 在講它不是在用它）`);
rank.sort((a, b) => b.core - a.core || b.nStyles - a.nStyles).forEach((r, i) =>
  console.log(
    `${String(i + 1).padStart(2)}. core=${String(r.core).padStart(3)} 自訂套數=${String(r.nStyles).padStart(2)} ` +
    `軸=${r.axisHit}/4 示範碼=${String(r.demoHits).padStart(3)} ` +
    `${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
  )
);
