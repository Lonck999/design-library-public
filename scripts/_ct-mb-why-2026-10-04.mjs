#!/usr/bin/env node
/* 2026-10-04 查「④ 未命中的那 7 個段落是誰」
 *
 * 🔴 為什麼不直接放寬門檻（G-11 第 1 條：停止猜測，改成觀察）：
 *    主張④實測 13/20，未命中的 7 個全部是 mb=10px / lh=25（ratio 0.400）。
 *    10px 正好是 0.5rem，而原站有 --space-0-5: 0.5rem ——
 *    所以這可能不是雜訊，而是「原站有兩套間距系統」。
 *    把門檻從 0.8 降到 0.6 可以讓它變綠，但那是**改尺去遷就資料**，
 *    等於把一個真實的結構事實蓋掉。先看清楚是誰，再決定主張怎麼寫。
 *
 * 用法：node scripts/_ct-mb-why-2026-10-04.mjs
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9600 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(join(tmpdir(), "ct-mbwhy-"));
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
await send("Emulation.setLocaleOverride", { locale: "en-US" }, sessionId);
await send("Network.setExtraHTTPHeaders", { headers: { "Accept-Language": "en-US" } }, sessionId);
await send("Page.navigate", { url: "https://api.example.com/" }, sessionId);
await new Promise(r => setTimeout(r, 6500));

const r = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => {
  const path = (el) => {
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && parts.length < 4; e = e.parentElement) {
      const cls = (e.className || '').toString().trim().split(/\\s+/).filter(Boolean).slice(0,2);
      parts.unshift(e.tagName.toLowerCase() + (cls.length ? '.' + cls.join('.') : ''));
    }
    return parts.join(' > ');
  };
  const rows = [];
  for (const p of [...document.querySelectorAll('p')].slice(0, 60)) {
    const cs = getComputedStyle(p);
    const lh = parseFloat(cs.lineHeight), mb = parseFloat(cs.marginBlockEnd);
    if (!isFinite(lh) || !isFinite(mb) || lh <= 0 || mb <= 0.5) continue;
    rows.push({ ratio: +(mb/lh).toFixed(3), lh:+lh.toFixed(1), mb:+mb.toFixed(1),
                fs: cs.fontSize, path: path(p),
                txt: (p.textContent||'').trim().replace(/\\s+/g,' ').slice(0,38) });
  }
  /* 分組：按 ratio 歸類 */
  const byRatio = {};
  for (const x of rows) (byRatio[x.ratio] ||= []).push(x);
  /* 同時取 --space-* 的解析值，確認 10px 是不是 --space-0-5 */
  const root = getComputedStyle(document.documentElement);
  const spaces = {};
  for (const k of ['--space-0-25','--space-0-5','--space-1','--space-1-5','--space-2'])
    spaces[k] = root.getPropertyValue(k).trim();
  const rem = parseFloat(root.fontSize);
  return { byRatio, spaces, rootFontSize: root.fontSize, rem, n: rows.length };
})()`}, sessionId);

if (r.__err || r.exceptionDetails) {
  console.log("❌", JSON.stringify(r.__err || r.exceptionDetails).slice(0, 500));
  cleanup(); process.exit(1);
}
const o = r.result.value;
console.log(`取樣 ${o.n} 個段落 / root font-size = ${o.rootFontSize}`);
console.log(`--space-* 解析值: ${JSON.stringify(o.spaces)}`);
console.log(`\n按 mb/lh 比值分組：`);
for (const [ratio, arr] of Object.entries(o.byRatio).sort((a, b) => +a[0] - +b[0])) {
  console.log(`\n  ratio=${ratio}  (${arr.length} 個)  lh=${arr[0].lh} mb=${arr[0].mb} fs=${arr[0].fs}`);
  /* 這個 mb 等於幾 rem？ */
  const inRem = (arr[0].mb / o.rem).toFixed(4);
  console.log(`     mb 換成 rem = ${inRem}rem  ⇒ ${Object.entries(o.spaces).find(([, v]) => Math.abs(parseFloat(v) - arr[0].mb) < 0.3)?.[0] ?? "(對不上任何 --space-*)"}`);
  [...new Set(arr.map(x => x.path))].slice(0, 6).forEach(p => console.log(`     ${p}`));
  console.log(`     e.g. "${arr[0].txt}"`);
}
cleanup();
process.exit(0);
