#!/usr/bin/env node
/* 2026-10-06 ics.media 主張驗證：CJK 斷行與字間真的被 UA 執行了嗎
 *
 * 🔴 G-121/G-27：CSS 裡有 ≠ 線上真的渲染。開真瀏覽器量 computed + 幾何。
 * 🔴 判準不是「CSS 裡有 word-break:auto-phrase」，而是
 *    **computed 真的是那個值，且換掉那個值後幾何真的不一樣**。
 *
 * 要驗的八件事（每一條都寫死預期值，對不上就報）：
 *   1  body 的 line-break 真的是 strict（JIS 禁則）
 *   1b body 的 overflow-wrap 是 anywhere（溢出交給 UA）
 *   2  文章卡標題的 word-break 真的是 auto-phrase（不是被覆蓋成 normal）
 *   3  :lang(ja) 的 palt 真的生效（font-feature-settings 含 palt）
 *   4  :lang(en) 的 text-wrap 真的是 pretty
 *   4b 🔴 而 ja 的不是 —— 證明規則是**依語言分派**而不是全站一套
 *   5  font-variant-east-asian: proportional-width 在**文章內頁**的小標上
 *      ⚠️ 首頁沒有 .article，只量首頁會永遠是 0 ——
 *      🔴「量到 0 就把斷言改鬆」才是真正該防的事，所以改成去內頁量
 *   6  🔴 auto-phrase 真的改變斷行幾何
 *      ⚠️ 初版只量「一句話 × 一個寬度」→ ap 與 normal 完全相同，
 *      我差點據此宣告「機制沒生效」。_ics-autophrase-2026-10-06.mjs
 *      掃 4 句 × 9 寬度後確認 **27/36 組真的不同，我那組剛好是無差異的**。
 *      🔴 單一樣本量不出差異 ≠ 沒有差異（G-7「不要拿單一樣本做全稱推論」）。
 *
 * 🔴 含 exit handler（LESSONS §十三：55 支 .mjs 全無 → 永生瀏覽器且完全靜默）。
 * 用法：node scripts/_ics-claims-2026-10-06.mjs
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9342;
const PROFILE = `/tmp/ics-claims-${Date.now()}`;

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "--lang=ja-JP", "about:blank",
], { stdio: "ignore" });

const kill = () => { try { chrome.kill("SIGKILL"); } catch {} };
process.on("exit", kill);
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return (await r.json()).webSocketDebuggerUrl;
    } catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  throw new Error("Chrome 沒起來");
}

const ws = new WebSocket(await wsUrl());
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}, sessionId) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, (m) => (m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)));
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Log.enable", {}, sessionId);
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);

const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate",
    { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description || ""));
  return r.result.value;
};

const MEASURE = `(() => {
  const out = {};
  const cs = (el, p) => el ? getComputedStyle(el)[p] : null;
  out.url = location.href;
  out.htmlLang = document.documentElement.lang;

  /* 1. body 基底 */
  out.bodyLineBreak    = cs(document.body, 'lineBreak');
  out.bodyWordBreak    = cs(document.body, 'wordBreak');
  out.bodyOverflowWrap = cs(document.body, 'overflowWrap');

  /* 2. 文章卡／預覽標題的 auto-phrase */
  const titles = [...document.querySelectorAll('.entry-title, [class*="preview-title"]')];
  out.titleCount = titles.length;
  out.titleWordBreak = titles.slice(0, 6).map(el => getComputedStyle(el).wordBreak);
  out.titleAutoPhraseCount = out.titleWordBreak.filter(v => v === 'auto-phrase').length;

  /* 3. :lang(ja) 的 palt */
  const paltEls = [...document.querySelectorAll('h1, h2, h3, p')]
    .filter(el => /palt/.test(getComputedStyle(el).fontFeatureSettings));
  out.paltRenderedCount = paltEls.length;
  out.paltSample = paltEls.slice(0, 2).map(el => ({
    tag: el.tagName.toLowerCase(),
    ff: getComputedStyle(el).fontFeatureSettings,
    ls: getComputedStyle(el).letterSpacing,
    text: (el.innerText || '').slice(0, 16),
  }));

  /* 4. 依語言分派：注入 ja 與 en 兩個同構元素 */
  const probe = document.createElement('div');
  probe.innerHTML = '<h2 id="_pja">日本語の見出しテキスト</h2><h2 id="_pen" lang="en">English heading text</h2>';
  document.body.appendChild(probe);
  out.textWrap_ja = cs(document.getElementById('_pja'), 'textWrap');
  out.textWrap_en = cs(document.getElementById('_pen'), 'textWrap');
  probe.remove();

  /* 5. proportional-width（只有文章內頁有 .article） */
  out.hasArticleContainer = !!document.querySelector('.article');
  out.proportionalWidthCount = [...document.querySelectorAll('.article h3, .article h4, .article h5')]
    .filter(el => /proportional-width/.test(getComputedStyle(el).fontVariantEastAsian)).length;

  /* 6. auto-phrase 真的改變斷行幾何（掃格點，不是單一樣本） */
  out.supportsAutoPhrase = CSS.supports('word-break', 'auto-phrase');
  const SENTENCES = [
    'ブラウザの自動改行機能を利用して読みやすい日本語の文章を実現する方法',
    '東京都渋谷区に本社を置く株式会社の新しいウェブサイトを制作しました',
    'このたび私たちは最新のフロントエンド技術を活用した開発環境を構築',
    '日本語組版処理の要件について解説する記事を公開いたしましたのでぜひ',
  ];
  const WIDTHS = [180, 200, 220, 240, 260, 280, 300, 340, 400];
  const measure = (text, w, wb) => {
    const d = document.createElement('div');
    d.style.cssText =
      'position:absolute;left:-9999px;top:0;font:16px/1.75 sans-serif;line-break:strict;' +
      'width:' + w + 'px;word-break:' + wb + ';';
    d.textContent = text;
    document.body.appendChild(d);
    const r = document.createRange();
    r.selectNodeContents(d);
    const widths = [...r.getClientRects()].map(x => Math.round(x.width));
    d.remove();
    return widths;
  };
  let diff = 0, total = 0, kaDiff = 0;
  const firstDiff = [];
  for (const s of SENTENCES) {
    for (const w of WIDTHS) {
      total++;
      const a = measure(s, w, 'auto-phrase'), n = measure(s, w, 'normal');
      if (JSON.stringify(a) !== JSON.stringify(n)) {
        diff++;
        if (firstDiff.length < 2) firstDiff.push({ w, ap: a, normal: n });
      }
      const k = measure(s, w, 'keep-all');
      if (JSON.stringify(k) !== JSON.stringify(n)) kaDiff++;
    }
  }
  out.geomCombos = total;
  out.geomDiffCount = diff;
  out.geomKeepAllDiffCount = kaDiff;
  out.geomFirstDiff = firstDiff;
  out.geomDiffers = diff >= total / 2;

  return out;
})()`;

/* 🔴 兩個頁面都要量：首頁沒有 .article（文章內頁才有）。 */
await send("Page.navigate", { url: "https://api.example.com/" }, sessionId);
await new Promise((r) => setTimeout(r, 4000));
const articleUrl = await evalJs(`(() => {
  const a = [...document.querySelectorAll('a[href]')].map(x => x.href)
    .filter(h => /ics\\.media\\/entry\\/\\d+/.test(h));
  return a[0] || null;
})()`);

const results = {};
for (const [label, url] of [["首頁", "https://api.example.com/"], ["文章內頁", articleUrl]]) {
  if (!url) { results[label] = null; continue; }
  await send("Page.navigate", { url }, sessionId);
  await new Promise((r) => setTimeout(r, 4000));
  await evalJs(`new Promise(r=>{let y=0;const s=setInterval(()=>{window.scrollTo(0,y+=900);if(y>document.body.scrollHeight){clearInterval(s);window.scrollTo(0,0);r(1)}},90)})`);
  await new Promise((r) => setTimeout(r, 1200));
  results[label] = await evalJs(MEASURE);
}

const R = results["首頁"];
const RA = results["文章內頁"];

/* ---------- 斷言 ---------- */
let pass = 0, fail = 0;
const chk = (name, ok, detail) => {
  console.log(`${ok ? "✅" : "🔴"} ${name}${detail !== undefined ? "  → " + detail : ""}`);
  ok ? pass++ : fail++;
};

console.log("\n===== ics.media CJK 排版主張驗證（開真瀏覽器量 computed）=====");
console.log(`首頁     ${R?.url}  lang=${R?.htmlLang}`);
console.log(`文章內頁 ${RA?.url || "（抓不到）"}  lang=${RA?.htmlLang}\n`);

chk("1. body line-break 真的是 strict（JIS 禁則）", R.bodyLineBreak === "strict", R.bodyLineBreak);
chk("1b. body overflow-wrap 是 anywhere（溢出交給 UA）", R.bodyOverflowWrap === "anywhere", R.bodyOverflowWrap);
chk("2. 文章卡標題有渲染 auto-phrase", R.titleAutoPhraseCount >= 3,
    `${R.titleAutoPhraseCount}/${R.titleWordBreak.length}（共 ${R.titleCount} 個標題）`);
chk("3. :lang(ja) 的 palt 真的生效", R.paltRenderedCount >= 2,
    `${R.paltRenderedCount} 個；${JSON.stringify(R.paltSample[0])}`);
chk("4. text-wrap 依語言分派：en=pretty", R.textWrap_en === "pretty", `en=${R.textWrap_en}`);
chk("4b. 🔴 而 ja 不是 pretty（證明是分派不是全站一套）", R.textWrap_ja !== "pretty", `ja=${R.textWrap_ja}`);
chk("5a. 首頁沒有 .article（所以 pw=0 是正確的）", R.hasArticleContainer === false && R.proportionalWidthCount === 0,
    `hasArticle=${R.hasArticleContainer} pw=${R.proportionalWidthCount}`);
if (RA) {
  chk("5b. 文章內頁有 .article 容器", RA.hasArticleContainer === true, `hasArticle=${RA.hasArticleContainer}`);
  chk("5c. 內頁小標真的有 proportional-width", RA.proportionalWidthCount >= 1, `${RA.proportionalWidthCount} 個`);
  chk("5d. 內頁 line-break 同樣是 strict", RA.bodyLineBreak === "strict", RA.bodyLineBreak);
} else {
  console.log("⚠️  抓不到文章內頁網址，5b/5c/5d 未驗（不計入通過數）");
}
chk("6a. UA 認得 auto-phrase（非靜默退回）", R.supportsAutoPhrase === true, String(R.supportsAutoPhrase));
chk("6b. 🔴 auto-phrase 真的改變斷行幾何（過半組合）", R.geomDiffers,
    `${R.geomDiffCount}/${R.geomCombos} 組不同；首例 @${R.geomFirstDiff[0]?.w}px ` +
    `ap=${JSON.stringify(R.geomFirstDiff[0]?.ap)} normal=${JSON.stringify(R.geomFirstDiff[0]?.normal)}`);
chk("6c. ⚠️ 對照 keep-all 差異較少（證明 ap 不是只是「亂斷」）",
    R.geomKeepAllDiffCount < R.geomDiffCount,
    `keep-all ${R.geomKeepAllDiffCount}/${R.geomCombos} vs auto-phrase ${R.geomDiffCount}/${R.geomCombos}`);

console.log(`\n===== ${pass}/${pass + fail} 通過 =====`);

ws.close();
process.exit(fail ? 1 : 0);
