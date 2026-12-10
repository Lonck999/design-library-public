#!/usr/bin/env node
/* 2026-11-02 bulkhead 規格行為實測（最小夾具，不是 bundle）
 *
 * 寫進 bundle 之前先量三件「我以為」的事，避免把推測寫成主張（paint-budget ③ 的教訓）：
 *   ① overflow-clip-margin 對 contain: paint 有沒有作用（Chrome 實作只對 overflow:clip？）
 *   ② contain: style 會不會把 counter-increment 關在子樹裡
 *   ③ popover（top layer）在 contain: content 祖先裡，是不是仍以視窗定位
 *   ④ contain: layout style（無 paint）時，子孫 transform 放大後超出宿主的部分可否被點到
 * 判讀全用 hit-test（elementFromPoint 尊重裁切）與 getBoundingClientRect，不用 regex。
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9450 + (process.pid % 200);
const profile = mkdtempSync(join(tmpdir(), "_tmp-bh-spec-"));
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--headless=new", "--no-first-run", "--disable-extensions", "about:blank"], { stdio: "ignore" });
let killed = false;
const reap = () => { if (!killed) { killed = true; try { chrome.kill("SIGKILL"); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} } };
process.on("exit", reap);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { reap(); process.exit(1); });
process.on("uncaughtException", (e) => { console.error("🔴 uncaught:", e?.stack || e); reap(); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error("🔴 unhandled:", e?.stack || e); reap(); process.exit(1); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 80 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl; } catch { await sleep(250); } }
const sock = new WebSocket(ws); await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
let id = 0; const pend = new Map();
sock.onmessage = (e) => { const m = JSON.parse(e.data.toString()); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
const cmd = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const { targetId } = await cmd("Target.createTarget", { url: "about:blank" });
const { sessionId } = await cmd("Target.attachToTarget", { targetId, flatten: true });
const S = (m, p) => cmd(m, p, sessionId);
await S("Runtime.enable");
await S("Emulation.setDeviceMetricsOverride", { width: 800, height: 600, deviceScaleFactor: 1, mobile: false });
const ev = async (expr) => { const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };

const html = `<!doctype html><style>
body{margin:0;font:16px/1.5 sans-serif}
.box{position:absolute;left:100px;width:200px;height:60px;background:#eee}
.kid{position:absolute;left:-10px;top:10px;width:20px;height:20px;background:red}
#a{top:20px;contain:paint}
#b{top:120px;contain:paint;overflow-clip-margin:12px}
#c{top:220px;contain:content;overflow-clip-margin:12px}
#d{top:320px;contain:layout style}
#e{top:420px;contain:layout style paint}
.grow{position:absolute;left:0;top:10px;width:20px;height:20px;background:blue;transform:scale(1.7);transform-origin:right center}
ol.c{counter-reset:steps}
.ctr li{counter-increment:steps}
</style>
<div class=box id=a><div class=kid></div></div>
<div class=box id=b><div class=kid></div></div>
<div class=box id=c><div class=kid></div></div>
<div class=box id=d><i class=grow></i></div>
<div class=box id=e><i class=grow></i></div>
<div style="position:absolute;top:520px;left:400px;width:300px">
  <div id=outer style="counter-reset:n"><section id=cs style="contain:style"><span style="counter-increment:n 5"></span></section><b id=after style="counter-increment:n 0"></b></div>
  <div id=outer2 style="counter-reset:n"><section><span style="counter-increment:n 5"></span></section><b id=after2></b></div>
</div>
<section id=host style="position:absolute;left:420px;top:20px;width:300px;height:200px;contain:content">
  <div id=fx style="position:fixed;top:0;left:0;width:10px;height:10px;background:green"></div>
  <div id=pop popover style="position:fixed;inset:auto;top:0;left:0;margin:0;width:10px;height:10px;padding:0;border:0">p</div>
</section>`;
await S("Page.navigate", { url: "data:text/html;charset=utf-8," + encodeURIComponent(html) });
await sleep(800);
const out = await ev(`(() => {
  const hit = (x,y) => { const e = document.elementFromPoint(x,y); return e ? (e.id || e.className || e.tagName) : null; };
  /* kid 左緣在 box 左邊 10px 外：x=95 是 box 外 5px（clip-margin 12px 內）*/
  const r = {};
  for (const id of ['a','b','c']) { const b = document.getElementById(id).getBoundingClientRect(); r[id] = hit(b.left - 5, b.top + 20); }
  /* grow：右緣錨定，scale 1.7 → 左側超出宿主 20*0.7=14px；x = 宿主左 - 6 */
  for (const id of ['d','e']) { const b = document.getElementById(id).getBoundingClientRect(); r[id] = hit(b.left - 6, b.top + 20); }
  document.getElementById('pop').showPopover();
  const fx = document.getElementById('fx').getBoundingClientRect(), pp = document.getElementById('pop').getBoundingClientRect(), hb = document.getElementById('host').getBoundingClientRect();
  r.fixed = { top: fx.top, left: fx.left }; r.popover = { top: pp.top, left: pp.left }; r.host = { top: hb.top, left: hb.left };
  /* counters：用 ::after 讀不到值 —— 改用 CSS counter() 渲染到 content 再讀 innerText 不行；用 getComputedStyle 的 counter-* 只回宣告。
     ⇒ 用 ::before content:counter(n) 並以字寬比較：'0' vs '5' 寬度相同 … 改成 counter(n, upper-roman) 量寬度（0→'0'，5→'V'）*/
  return r;
})()`);
/* counter 單獨量：注入 ::before 用 counter(n, lower-alpha)，0 → '0'、5 → 'e'（寬度不同不可靠）⇒ 改讀 accessibility tree 名稱 */
await ev(`(()=>{ const st=document.createElement('style'); st.textContent='#after::before,#after2::before{content:"[" counter(n) "]"}'; document.head.appendChild(st); })()`);
await S("Accessibility.enable");
const tree = await S("Accessibility.getFullAXTree");
const texts = tree.nodes.map(n => n.name?.value).filter(v => v && /^\[\d+\]$/.test(v));
out.counterTexts = texts;
console.log(JSON.stringify(out, null, 1));
sock.close(); reap();
