#!/usr/bin/env node
/* 2026-10-13 診斷主張 5：被跳過的區塊高度為什麼不等於佔位值
 * 🔴 G-11：不猜，去問瀏覽器。三個問題分開量：
 *   ① Chrome 把 `contain-intrinsic-size: 1px 250px` 的 computed 序列化成什麼？
 *      （量到的是 "auto 1px auto 250px" —— 那個 auto 是我寫的還是它加的？）
 *   ② 佔位值管的是 content box 還是 border box？（padding 要不要算進去）
 *   ③ `auto` 關鍵字在「曾經被算過」之後會不會改用記住的真值？
 */
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9960 + (process.pid % 40);
const profile = mkdtempSync(join(tmpdir(), "pb-cis-"));

/* 乾淨的最小夾具：只問 containment，不受 bundle 其他規則干擾。
   🔴 真實內容 500px vs 佔位 250px 刻意不同 —— 否則兩者分不出來。 */
const fixture = join(tmpdir(), "pb-cis-fixture.html");
writeFileSync(fixture, `<!DOCTYPE html><html><head><style>
  body { margin:0 }
  .spacer { height: 8000px; background:#eee }
  .plain   { content-visibility:auto; contain-intrinsic-size: 1px 250px; }
  .withpad { content-visibility:auto; contain-intrinsic-size: 1px 250px; padding: 48px 0; }
  .remember{ content-visibility:auto; contain-intrinsic-size: auto 1px auto 250px; }
  .noauto  { content-visibility:auto; contain-intrinsic-size: 250px; }
  .box p { margin:0; height: 500px }
</style></head><body>
<div class="spacer"></div>
<div class="box plain"    id="a"><p>a</p></div>
<div class="box withpad"  id="b"><p>b</p></div>
<div class="box remember" id="c"><p>c</p></div>
<div class="box noauto"   id="d"><p>d</p></div>
<div class="spacer"></div>
</body></html>`);

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--headless=new", "--no-first-run", "--disable-extensions",
  "--allow-file-access-from-files", "--window-size=1000,800", "about:blank",
], { stdio: "ignore" });
let killed = false;
const reap = () => { if (!killed) { killed = true; try { chrome.kill("SIGKILL"); } catch {} } };
process.on("exit", reap);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { reap(); process.exit(1); });
process.on("uncaughtException", (e) => { console.error("🔴", e?.stack || e); reap(); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error("🔴", e?.stack || e); reap(); process.exit(1); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await sleep(250); }
  }
  throw new Error("Chrome 沒起來");
}
const sock = new WebSocket(await wsUrl());
await new Promise((r, j) => { sock.onopen = r; sock.onerror = () => j(new Error("CDP 失敗")); });
let id = 0; const pend = new Map();
sock.onmessage = (e) => { const m = JSON.parse(e.data.toString());
  if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
const cmd = (me, p = {}, sid) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej });
  sock.send(JSON.stringify({ id: i, method: me, params: p, ...(sid ? { sessionId: sid } : {}) })); });
const { targetId } = await cmd("Target.createTarget", { url: "about:blank" });
const { sessionId } = await cmd("Target.attachToTarget", { targetId, flatten: true });
const S = (m, p) => cmd(m, p, sessionId);
await S("Runtime.enable"); await S("Page.enable");
const ev = async (x) => {
  const r = await S("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
  return r.result.value;
};

await S("Emulation.setDeviceMetricsOverride", { width: 1000, height: 800, deviceScaleFactor: 1, mobile: false });
await S("Page.navigate", { url: pathToFileURL(fixture).href });
await sleep(1500);

const READ = `(() => ['a','b','c','d'].map(k => { const el = document.getElementById(k);
  const s = getComputedStyle(el); const r = el.getBoundingClientRect();
  return { id: k, cls: el.className.replace('box ',''),
           cisComputed: s.containIntrinsicSize,
           h: Math.round(r.height),
           contentH: Math.round(r.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)),
           pad: s.paddingTop + '/' + s.paddingBottom }; }))()`;

console.log("════ ① 從未被捲到（元素在 8000px 之後，絕對沒被算過）");
console.log("   夾具真實內容 500px，佔位值寫 250px ⇒ 兩者分得出來\n");
for (const r of await ev(READ)) console.log("   ", JSON.stringify(r));

console.log("\n🔴 讀法：");
console.log("   • `cisComputed` 若是 `auto 1px auto 250px` 而 CSS 寫 `1px 250px`");
console.log("     ⇒ 那個 auto 是 **Chrome 序列化時補的**，不是我寫的");
console.log("   • `h` 等於 250 ⇒ 佔位值管 content box；等於 250+96 ⇒ 管 border box");

console.log("\n════ ② 捲過去一輪（讓它們都被真的算過）再回頂");
await ev(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,60));}scrollTo(0,0);await new Promise(r=>setTimeout(r,600));})()`);
for (const r of await ev(READ)) console.log("   ", JSON.stringify(r));

console.log("\n🔴 讀法：");
console.log("   • 若 h 從 250 變成 500（＝真實內容高）");
console.log("     ⇒ `auto` 關鍵字生效：瀏覽器改用**記住的真值**，不再用佔位值");
console.log("     ⇒ 🔴 那麼主張 5 斷言「h === 佔位值」本身就是錯的判準 ——");
console.log("        它只在「從未被算過」時成立，而我的驗證器是先捲動再量。");
console.log("   • 若 .noauto 的 h 仍是 250 而其他變了 ⇒ 差別來自 `auto` 關鍵字");

sock.close(); reap();
