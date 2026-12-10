#!/usr/bin/env node
/* 2026-10-06 實測 bundles/cjk-measure 的 JS 元件在真瀏覽器上能不能用
 *
 * 🔴 判準（AGENTS.md）：「寫在註解裡的方案、切不動的功能都算沒做完」。
 *    components.bundle.js 寫完不等於它能跑 ——
 *    必須真的載進頁面、呼叫每一個匯出的函式、檢查回傳值。
 *
 * 🔴 而且兩個方向都要測（memory：「該響時響」與「不該響時靜默」）：
 *      ① 正常的 examples/index.html → auditLang 應該**零問題**
 *      ② 拿掉 lang → auditLang 應該**抓到它**
 *      ③ 植入 <wbr> / 行內 word-break → 紅線檢查應該**報違規**
 *    少了②③的話，一個「永遠回傳空陣列」的壞函式也會全綠。
 *
 * 🔴 含 exit handler（LESSONS §十三）。
 * 用法：node scripts/_cm-js-live-2026-10-06.mjs
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9344;
const HTTP_PORT = 8744;
const PROFILE = `/tmp/cm-js-${Date.now()}`;

/* 🔴 用本機 http server —— file:// 下 @import 與相對路徑行為會不同 */
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png" };
const server = createServer(async (req, res) => {
  try {
    const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
    const fp = path.join(ROOT, rel);
    if (!fp.startsWith(ROOT) || !existsSync(fp)) { res.writeHead(404); return res.end("404"); }
    const body = await readFile(fp);
    res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream" });
    res.end(body);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
await new Promise((r) => server.listen(HTTP_PORT, "127.0.0.1", r));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "--lang=ja-JP", "about:blank",
], { stdio: "ignore" });

const cleanup = () => {
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
};
process.on("exit", cleanup);
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { cleanup(); process.exit(1); });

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
const logs = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Log.entryAdded") logs.push(m.params.entry);
  if (m.method === "Runtime.exceptionThrown")
    logs.push({ level: "error", text: JSON.stringify(m.params.exceptionDetails).slice(0, 300) });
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
  if (r.exceptionDetails)
    throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description || ""));
  return r.result.value;
};

await send("Page.navigate",
  { url: `http://127.0.0.1:${HTTP_PORT}/bundles/cjk-measure/examples/ui-kit.html` }, sessionId);
await new Promise((r) => setTimeout(r, 2500));

const src = await readFile(path.join(ROOT, "bundles/cjk-measure/components/components.bundle.js"), "utf8");
await evalJs(src);

let pass = 0, fail = 0;
const chk = (name, ok, detail) => {
  console.log(`${ok ? "✅" : "🔴"} ${name}${detail !== undefined ? "  → " + detail : ""}`);
  ok ? pass++ : fail++;
};

console.log("\n===== cjk-measure 元件庫實測（真瀏覽器 + http server）=====\n");

const api = await evalJs(`window.CjkMeasure ? Object.keys(window.CjkMeasure) : null`);
chk("① 模組載入且匯出完整", Array.isArray(api) && api.length >= 6, JSON.stringify(api));

const sup = await evalJs(`JSON.stringify(window.CjkMeasure.supportReport())`);
const supObj = JSON.parse(sup);
chk("② supportReport 的對照組是 true（CSS.supports 可用）", supObj._control === true, sup);
chk("②b 本機 Chrome 支援 auto-phrase", supObj.autoPhrase === true, String(supObj.autoPhrase));

const a1 = JSON.parse(await evalJs(`JSON.stringify((() => {
  var r = window.CjkMeasure.auditLang();
  return { problems: r.problems.length, scanned: r.scanned, unknown: r.unknownLang.length };
})())`));
chk("③ 正常頁面 auditLang 零問題", a1.problems === 0, JSON.stringify(a1));
chk("③b 而且真的掃到東西（不是掃 0 個所以沒問題）", a1.scanned >= 5, `scanned=${a1.scanned}`);

const a2 = JSON.parse(await evalJs(`JSON.stringify((() => {
  var orig = document.documentElement.getAttribute('lang');
  document.documentElement.removeAttribute('lang');
  var saved = [];
  document.body.querySelectorAll('[lang]').forEach(function (el) {
    saved.push([el, el.getAttribute('lang')]); el.removeAttribute('lang');
  });
  var n = window.CjkMeasure.auditLang().problems.length;
  if (orig) document.documentElement.setAttribute('lang', orig);
  saved.forEach(function (p) { p[0].setAttribute('lang', p[1]); });
  return { problemsAfterRemovingLang: n };
})())`));
chk("④ 🔴 拿掉 lang 後 auditLang 真的報問題", a2.problemsAfterRemovingLang > 0, JSON.stringify(a2));

const a3 = await evalJs(`String(window.CjkMeasure.auditLang().problems.length)`);
chk("④b 還原後回到零問題（污染檢查）", a3 === "0", `problems=${a3}`);

const red1 = await evalJs(`JSON.stringify(window.CjkMeasure.assertNoLineBreakMutation())`);
chk("⑤ 乾淨頁面沒有斷行污染", JSON.parse(red1).ok === true, red1.slice(0, 140));

const r2 = JSON.parse(await evalJs(`JSON.stringify((() => {
  var p = document.createElement('p');
  p.innerHTML = '日本語<wbr>テキスト';
  document.body.appendChild(p);
  var r = window.CjkMeasure.assertNoLineBreakMutation();
  p.remove();
  return { ok: r.ok, kinds: r.violations.map(function (v) { return v.kind; }) };
})())`));
chk("⑥ 🔴 插入 <wbr> 後紅線檢查報違規", r2.ok === false && r2.kinds.includes("wbr"), JSON.stringify(r2));

const r3 = JSON.parse(await evalJs(`JSON.stringify((() => {
  var p = document.createElement('p');
  p.style.wordBreak = 'break-all';
  p.textContent = '日本語';
  document.body.appendChild(p);
  var r = window.CjkMeasure.assertNoLineBreakMutation();
  p.remove();
  return { ok: r.ok, kinds: r.violations.map(function (v) { return v.kind; }) };
})())`));
chk("⑥b 🔴 行內 word-break 也被抓到", r3.ok === false && r3.kinds.includes("inline-style"), JSON.stringify(r3));

const r4 = await evalJs(`String(window.CjkMeasure.assertNoLineBreakMutation().ok)`);
chk("⑥c 還原後回到乾淨（污染檢查）", r4 === "true", `ok=${r4}`);

const mm = JSON.parse(await evalJs(
  `JSON.stringify(window.CjkMeasure.measureChars(document.querySelector('.cm-measure-narrow')))`
) || "null");
chk("⑦ measureChars 算出每行字數",
    mm && typeof mm.charsPerLine === "number" && mm.charsPerLine > 0, JSON.stringify(mm));
chk("⑦b 44ch 的容器落在 20~45 字的舒適區", mm && mm.withinComfortRange === true,
    `charsPerLine=${mm?.charsPerLine} charWidth=${mm?.charWidth}`);

const d = JSON.parse(await evalJs(`JSON.stringify((() => {
  var r = window.CjkMeasure.diagnose();
  return { claimActive: r.claimActive, langProblems: r.lang.problems.length, measures: r.measures.length };
})())`));
chk("⑧ diagnose 回報主張生效中", d.claimActive === true, JSON.stringify(d));

/* 🔴 排除 favicon 404 —— 那是這支測試腳本的 http server 沒提供 favicon，
   不是 bundle 的問題。⚠ 排除條件寫得很窄（必須同時是 network 來源、
   404、且網址結尾是 favicon.ico），不可寫成「忽略所有 network 錯誤」——
   那會把真的載不到 CSS 一起放行。 */
const isTestHarnessNoise = (l) =>
  l.source === "network" &&
  /404/.test(l.text || "") &&
  /\/favicon\.ico$/.test(l.url || "");

const errs = logs.filter((l) => l.level === "error" && !isTestHarnessNoise(l));
const excluded = logs.filter((l) => l.level === "error" && isTestHarnessNoise(l));
chk("⑨ 頁面沒有 console error（已排除測試 harness 的 favicon 404）",
    errs.length === 0,
    errs.length ? JSON.stringify(errs.slice(0, 2)).slice(0, 200)
                : `0 個${excluded.length ? `（排除 ${excluded.length} 筆 favicon 404）` : ""}`);

console.log(`\n===== ${pass}/${pass + fail} 通過 =====`);

ws.close();
process.exit(fail ? 1 : 0);
