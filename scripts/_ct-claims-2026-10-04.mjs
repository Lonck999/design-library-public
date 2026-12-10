#!/usr/bin/env node
/* 2026-10-04 capline-trim 主張實測（開真瀏覽器量 computed，G-7 的「量到的才寫實測」）
 *
 * 要驗的六條主張，每一條都寫死預期值：
 *   ① text-box-trim 在原站 * 選擇器上生效 → 所有元素 computed 都是 trim-both
 *   ② 🔴 trim 真的改變幾何：同一段文字 trim 前後的 offsetHeight 不同
 *      （這是整份 bundle 的命脈 —— 若幾何沒變，text-box 就只是個沒作用的宣告）
 *   ③ 1cap 不隨 locale 變，1lh 會隨 --line-height-scale 變
 *      （原站 html[lang="zh-hans"] { --line-height-scale: 1.15 }）
 *   ④ margin-block-end 的解析值是該元素自己 line-height 的**簡單倍數**
 *      —— 外距是從字型算出來的，不是挑的數字
 *      🔴 第一版我把這條寫成「等於 1lh」，實測 2/27 → ❌。
 *         逐筆看樣本才發現 lh=30 / mb=19.8 正好是 0.66lh，而原站 CSS 裡
 *         確實有 0.33lh / 0.5lh / 0.66lh / 0.75lh / 1.125lh / 1.33lh / 1.75lh。
 *         **壞的是我的斷言不是來源** —— 改成驗「mb/lh 落在原站宣告過的倍數集合」。
 *         ⚠️ 這條教訓的形狀跟 G-7 下半段一樣：拿單一樣本（1lh 出現 23 次，
 *         是最常見的那個）做全稱推論，而最常見不等於唯一。
 *   ⑤ 🔴 .Footer 的 calc(0.5cap + 0.0333em - 0.5lh) 是負值（把外距往回收）
 *   ⑥ dualTheme：原站用 prefers-color-scheme 還是 light-dark()？
 *      （KNOWN-ISSUES 2026-10-02 有 probe-theme 對 light-dark 型報假陰性，
 *        所以自己用 CDP 強制兩輪量 computed，不採信 theme-modes.json）
 *
 * 用法：node scripts/_ct-claims-2026-10-04.mjs
 *       node scripts/_ct-claims-2026-10-04.mjs --json
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9700 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(join(tmpdir(), "ct-claims-"));
const JSONOUT = process.argv.includes("--json");

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });

const cleanup = () => {
  try { chrome.kill("SIGKILL"); } catch {}
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
};
process.on("exit", cleanup);
process.on("SIGINT", () => { cleanup(); process.exit(130); });
process.on("SIGTERM", () => { cleanup(); process.exit(143); });
process.on("uncaughtException", (e) => { console.error(e); cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await new Promise(r => setTimeout(r, 250)); }
  }
  throw new Error("Chrome 沒起來");
}
const ws = new WebSocket(await wsUrl());
await new Promise(r => ws.addEventListener("open", r));
let id = 0; const pend = new Map();
ws.addEventListener("message", ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
});
const send = (method, params = {}, sid) => new Promise(res => {
  const i = ++id; pend.set(i, m => res(m.error ? { __err: m.error } : m.result));
  ws.send(JSON.stringify({ id: i, method, params, sessionId: sid }));
});

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
for (const d of ["Page", "Runtime", "Log", "Network", "Emulation"]) await send(d + ".enable", {}, sessionId);

const evalIn = async (expr) => {
  const r = await send("Runtime.evaluate",
    { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.__err || r.exceptionDetails)
    throw new Error(JSON.stringify(r.__err || r.exceptionDetails).slice(0, 400));
  return r.result.value;
};

async function goto(url, { locale, scheme } = {}) {
  if (locale) {
    await send("Emulation.setLocaleOverride", { locale }, sessionId);
    await send("Network.setExtraHTTPHeaders", { headers: { "Accept-Language": locale } }, sessionId);
  }
  if (scheme)
    await send("Emulation.setEmulatedMedia",
      { features: [{ name: "prefers-color-scheme", value: scheme }] }, sessionId);
  await send("Page.navigate", { url }, sessionId);
  await new Promise(r => setTimeout(r, 6000));
  /* 等字型真的載完 —— 度量單位在 fallback 字型下會是完全不同的數字 */
  await evalIn("document.fonts.ready.then(()=>1)");
  await new Promise(r => setTimeout(r, 800));
}

const URL_SITE = "https://api.example.com/";
const checks = [];
const check = (no, desc, pass, got) => {
  checks.push({ no, desc, pass, got });
  if (!JSONOUT) console.log(`  ${pass ? "✅" : "❌"} ${no} ${desc}\n       → ${got}`);
};

/* ===== 第一輪：英文 locale ===== */
if (!JSONOUT) console.log(`\n${"=".repeat(72)}\n第一輪：locale=en-US, prefers-color-scheme=dark`);
await goto(URL_SITE, { locale: "en-US", scheme: "dark" });

/* ① text-box computed 全站生效 */
const r1 = await evalIn(`(() => {
  const sels = ['body','h1','h2','h3','p','a','li','.Button','footer'];
  const out = {};
  for (const s of sels) { const e = document.querySelector(s); if (!e) continue;
    const cs = getComputedStyle(e);
    out[s] = cs.getPropertyValue('text-box-trim').trim() + '|' + cs.getPropertyValue('text-box-edge').trim(); }
  return out;
})()`);
const vals = Object.values(r1);
check("①", "text-box-trim/edge 在原站每個取樣元素上都是 trim-both|cap alphabetic",
  vals.length >= 6 && vals.every(v => v === "trim-both|cap alphabetic"),
  `${vals.length} 個元素，相異值 = ${JSON.stringify([...new Set(vals)])}`);

/* ② 🔴 trim 真的改變幾何（整份 bundle 的命脈） */
const r2 = await evalIn(`(() => {
  const mk = (trim) => {
    const d = document.createElement('div');
    d.textContent = 'Hxp';
    d.style.cssText = 'position:absolute;left:-9999px;top:0;width:300px;'
      + 'font-family:' + getComputedStyle(document.body).fontFamily + ';'
      + 'font-size:40px;line-height:2;';
    d.style.setProperty('text-box', trim);
    document.body.appendChild(d);
    const h = d.getBoundingClientRect().height;
    d.remove();
    return +h.toFixed(3);
  };
  const normal = mk('normal'), trimmed = mk('trim-both cap alphabetic');
  return { normal, trimmed, delta: +(normal - trimmed).toFixed(3),
           expectedHalfLeading: +(40*2 - 40) .toFixed(3) };
})()`);
check("②", "text-box: trim-both 真的把 half-leading 從盒高裡拿掉（幾何改變，不只是宣告）",
  r2.delta > 1 && r2.trimmed < r2.normal,
  `normal=${r2.normal}px trim-both=${r2.trimmed}px 差 ${r2.delta}px（font-size 40 / line-height 2 ⇒ 理論 leading ${r2.expectedHalfLeading}px）`);

/* ③a 英文下的度量 */
const metricsEn = await evalIn(`(() => {
  const cs = getComputedStyle(document.body);
  const d = document.createElement('div');
  d.style.cssText='position:absolute;left:-9999px;visibility:hidden';
  d.style.fontFamily = cs.fontFamily; d.style.fontSize = cs.fontSize; d.style.lineHeight = cs.lineHeight;
  document.body.appendChild(d);
  const u = x => { d.style.height='1'+x; return +d.getBoundingClientRect().height.toFixed(3); };
  const o = { fontSize: cs.fontSize, lineHeight: cs.lineHeight,
              scale: getComputedStyle(document.documentElement).getPropertyValue('--line-height-scale').trim() || '(未設)',
              cap:u('cap'), ex:u('ex'), ch:u('ch'), lh:u('lh'), rem:u('rem') };
  d.remove(); return o;
})()`);

/* ④ 🔴 原站的垂直外距有**兩種字型相對單位**，而它們的差別正是本份的核心：
      (a) `em`  = font-size 的倍數        → 基底規則 `p { margin-block: 0 0.5em }`
      (b) `lh`  = font-size × line-height → 覆寫 `.Highlight hgroup p { 0.66lh }`
                                            `.Article-main p { 1lh }`
   🔴 em 與 lh 都是「相對字型」但相對的不是同一個東西：
      em 只看字級，lh 連行高一起看 —— 所以 html[lang=zh-hans] 把
      --line-height-scale 調成 1.15 時，**lh 的那些外距會跟著變寬，em 的不會**。
      這就是「留白跟著排版節奏走」與「留白只跟著字級走」的分界。
   實測分組（node scripts/_ct-mb-why-2026-10-04.mjs → 本斷言）：
      ratio 0.66 ×11 ＋ 1.00 ×2 → lh 組（.Highlight-content 散文）
      ratio 0.40 ×7            → em 組（0.5em；lh 比值 0.4 = 0.5/1.25）
   ⚠️ 第一版我把 em 組誤判成 `--space-0-5`，因為 rem 正好 20px 而那些元素
      font-size 也是 20px ⇒ 10px 同時對得上兩種解釋。**數字對上不等於來源對上**，
      要去 CSS 裡找真正的宣告（`grep 'margin-block.*0.5em'`）才分得出來。
      已 grep 確認基底規則是 `p { margin-block: 0px 0.5em }`，與 --space-* 無關。 */
const r4 = await evalIn(`(() => {
  const LH_MULT = [0.25,0.33,0.5,0.66,0.75,1,1.125,1.25,1.33,1.75];
  const EM_MULT = [0.4,0.5,0.66,0.75,0.9,1];
  const rows = [];
  for (const p of [...document.querySelectorAll('p')].slice(0, 60)) {
    const cs = getComputedStyle(p);
    const fs = parseFloat(cs.fontSize);
    const lh = parseFloat(cs.lineHeight), mb = parseFloat(cs.marginBlockEnd);
    if (![fs,lh,mb].every(isFinite) || lh <= 0 || fs <= 0 || mb <= 0.5) continue;
    const byLh = LH_MULT.find(m => Math.abs(mb/lh - m) < 0.02) ?? null;
    const byEm = EM_MULT.find(m => Math.abs(mb/fs - m) < 0.02) ?? null;
    rows.push({ fs:+fs.toFixed(1), lh:+lh.toFixed(1), mb:+mb.toFixed(1),
                lhRatio:+(mb/lh).toFixed(3), emRatio:+(mb/fs).toFixed(3), byLh, byEm });
  }
  /* 🔴 歸屬：lh 優先（它是被覆寫上去的那一層），剩下的看 em */
  const lhOnly = rows.filter(r => r.byLh !== null);
  const emOnly = rows.filter(r => r.byLh === null && r.byEm !== null);
  const neither = rows.filter(r => r.byLh === null && r.byEm === null);
  return { total: rows.length, lhGroup: lhOnly.length, emGroup: emOnly.length,
           neither: neither.length, neitherSample: neither.slice(0, 4),
           lhMults: [...new Set(lhOnly.map(r=>r.byLh))].sort((x,y)=>x-y),
           emMults: [...new Set(emOnly.map(r=>r.byEm))].sort((x,y)=>x-y) };
})()`);
check("④", "每個段落的垂直外距都是字型相對單位算出來的，且 lh 組（跟行高走）與 em 組（只跟字級走）兩層都真的在用",
  r4.total >= 5 && r4.neither === 0 && r4.lhGroup > 0 && r4.emGroup > 0,
  `共 ${r4.total}：lh 倍數 ${r4.lhGroup} 個${JSON.stringify(r4.lhMults)}、` +
  `em 倍數 ${r4.emGroup} 個${JSON.stringify(r4.emMults)}、兩者都不是 ${r4.neither} 個` +
  (r4.neither ? `\n         🔴 落在兩套之外 ${JSON.stringify(r4.neitherSample)}` : ""));

/* ⑤ .Footer 的 calc(0.5cap + 0.0333em - 0.5lh) 是負值 */
const r5 = await evalIn(`(() => {
  const el = document.querySelector('.Footer glyphs-giant-hover-title')
          || document.querySelector('glyphs-giant-hover-title');
  if (!el) return { found:false };
  const cs = getComputedStyle(el);
  const fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight);
  /* 現場量 1cap */
  const d = document.createElement('div');
  d.style.cssText='position:absolute;left:-9999px;visibility:hidden';
  d.style.fontFamily=cs.fontFamily; d.style.fontSize=cs.fontSize; d.style.lineHeight=cs.lineHeight;
  document.body.appendChild(d); d.style.height='1cap';
  const cap = d.getBoundingClientRect().height; d.remove();
  const expect = 0.5*cap + 0.0333*fs - 0.5*lh;
  return { found:true, fontSize:fs, lineHeight:lh, cap:+cap.toFixed(3),
           computedMB: cs.marginBlockEnd, expectCalc:+expect.toFixed(3) };
})()`);
check("⑤", ".Footer 大標的 calc(0.5cap + 0.0333em − 0.5lh) 解出負值（把外距往回收，而非加寬）",
  r5.found && r5.expectCalc < 0,
  r5.found ? `fontSize=${r5.fontSize} lineHeight=${r5.lineHeight} 1cap=${r5.cap} ⇒ calc=${r5.expectCalc}px（computed marginBlockEnd=${r5.computedMB}）`
           : "❌ 元素不在首頁上（主張作廢，不可寫成實測）");

/* ===== 第二輪：zh-Hans locale（驗 ③ 的另一半） ===== */
if (!JSONOUT) console.log(`\n${"=".repeat(72)}\n第二輪：locale=zh-CN（原站 html[lang="zh-hans"] 會套 --line-height-scale: 1.15）`);
await goto(URL_SITE, { locale: "zh-CN", scheme: "dark" });
const metricsZh = await evalIn(`(() => {
  const cs = getComputedStyle(document.body);
  const d = document.createElement('div');
  d.style.cssText='position:absolute;left:-9999px;visibility:hidden';
  d.style.fontFamily = cs.fontFamily; d.style.fontSize = cs.fontSize; d.style.lineHeight = cs.lineHeight;
  document.body.appendChild(d);
  const u = x => { d.style.height='1'+x; return +d.getBoundingClientRect().height.toFixed(3); };
  const o = { lang: document.documentElement.lang, fontSize: cs.fontSize, lineHeight: cs.lineHeight,
              scale: getComputedStyle(document.documentElement).getPropertyValue('--line-height-scale').trim() || '(未設)',
              cap:u('cap'), ex:u('ex'), lh:u('lh') };
  d.remove(); return o;
})()`);

check("③", "1cap 不隨 locale 變（字型度量）而 1lh 會變（作者設的 --line-height-scale）",
  metricsEn.cap === metricsZh.cap && metricsEn.lh !== metricsZh.lh,
  `en: 1cap=${metricsEn.cap} 1lh=${metricsEn.lh} scale=${metricsEn.scale}  |  ` +
  `zh(${metricsZh.lang}): 1cap=${metricsZh.cap} 1lh=${metricsZh.lh} scale=${metricsZh.scale}`);

/* ===== 第三輪：雙主題（不採信 theme-modes.json，KNOWN-ISSUES 2026-10-02） ===== */
if (!JSONOUT) console.log(`\n${"=".repeat(72)}\n第三輪：prefers-color-scheme 強制兩輪量 computed`);
const FIELDS = `(() => {
  const g = (s, p) => { const e = document.querySelector(s); return e ? getComputedStyle(e)[p] : null; };
  const root = getComputedStyle(document.documentElement);
  return {
    usedColorScheme: root.colorScheme,
    bodyBg: g('body','backgroundColor'), bodyColor: g('body','color'),
    h1: g('h1','color'), aColor: g('a','color'),
    btnBg: g('.Button','backgroundColor'), btnColor: g('.Button','color'),
    tonePage: root.getPropertyValue('--_tone-page-surface').trim(),
    primary: root.getPropertyValue('--_tone-primary-surface').trim(),
    lightDarkInCss: root.getPropertyValue('--button-background').trim(),
  };
})()`;
await goto(URL_SITE, { locale: "en-US", scheme: "light" });
const fLight = await evalIn(FIELDS);
await goto(URL_SITE, { locale: "en-US", scheme: "dark" });
const fDark = await evalIn(FIELDS);
const diff = Object.keys(fLight).filter(k => fLight[k] !== fDark[k]);
check("⑥", "雙主題是驗過的不是採信的：強制 prefers-color-scheme 兩輪，欄位真的變",
  diff.length > 0,
  `${diff.length}/${Object.keys(fLight).length} 個欄位不同 → ${JSON.stringify(diff)}\n` +
  `         light: ${JSON.stringify(fLight)}\n         dark : ${JSON.stringify(fDark)}`);

const pass = checks.filter(c => c.pass).length;
if (JSONOUT) {
  console.log(JSON.stringify({ pass, total: checks.length, checks,
    metricsEn, metricsZh, trimGeometry: r2, themeLight: fLight, themeDark: fDark }, null, 2));
} else {
  console.log(`\n${"=".repeat(72)}\n結果：${pass}/${checks.length} 條主張成立`);
  if (pass !== checks.length)
    console.log("🔴 有主張不成立 —— 不可寫進 DESIGN.md 的 description，必須改寫或刪除該主張");
}
cleanup();
process.exit(pass === checks.length ? 0 : 1);
