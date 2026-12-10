#!/usr/bin/env node
/* 2026-10-03 修 audit-render 報的真實對比不足（bundle 自己的，不是原站的）
 *
 * audit-render 報了三種：
 *   ① primary 按鈕文字 oklch(0.96 .018 272.314) on primary → 4.13（需 4.5）
 *      淺色與深色主題都中
 *   ② kbd.af-badge 文字 oklch(0.92 .004 286.32) on base-300 → 1.09
 *   ③ footer 連結 primary-dark on base200-dark → 3.6
 *
 * 🔴 這三個都是**我的 bundle 的問題**，不是原站的。
 *    所以要真的改掉，不是寫註解解釋掉。
 *
 * 這支只負責算：找出能通過 AA 的候選值，並印出 hex 供 DESIGN.md 用。
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9402;
const PROFILE = `/tmp/af-fix-${Date.now()}`;

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check", "about:blank",
], { stdio: "ignore" });
const kill = () => { try { chrome.kill("SIGKILL"); } catch {} };
process.on("exit", kill);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  throw new Error("Chrome 沒起來");
}
const ws = new WebSocket(await wsUrl());
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}, sid) => new Promise((res) => {
  const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params, sessionId: sid }));
});

const { result: { targetId } } = await send("Target.createTarget", { url: "about:blank" });
const { result: { sessionId: S } } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Runtime.enable", {}, S);

/* 用普通字串拼，避免嵌套樣板字面值（Node 會把內層 ${} 先吃掉）*/
const EXPR = [
  '(() => {',
  '  const cv = document.createElement("canvas"); cv.width = cv.height = 1;',
  '  const x = cv.getContext("2d", { willReadFrequently: true });',
  '  const rgb = (v) => { x.clearRect(0,0,1,1); x.fillStyle = v; x.fillRect(0,0,1,1);',
  '    const d = x.getImageData(0,0,1,1).data; return [d[0],d[1],d[2]]; };',
  '  const L = (c) => { const f = (v) => { v /= 255;',
  '      return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };',
  '    return 0.2126*f(c[0]) + 0.7152*f(c[1]) + 0.0722*f(c[2]); };',
  '  const cr = (a,b) => { const s = [L(a),L(b)].sort((p,q)=>q-p);',
  '    return Math.round((s[0]+0.05)/(s[1]+0.05)*100)/100; };',
  '  const hex = (c) => "#" + c.map(n => n.toString(16).padStart(2,"0")).join("").toUpperCase();',
  '  const out = [];',
  '  const add = (label, fg, bg) => out.push([label, cr(rgb(fg), rgb(bg)), hex(rgb(fg)), hex(rgb(bg))]);',
  '',
  '  const pL = "oklch(45% .24 277.023)";',
  '  const pD = "oklch(58% .233 277.117)";',
  '  const b3L = "oklch(95% 0 0)";',
  '  const b2D = "oklch(23.26% .014 253.1)";',
  '',
  '  out.push(["--- (1) primary 按鈕文字 ---", 0, "", ""]);',
  '  add("現況 .96 on primary-light", "oklch(96% .018 272.314)", pL);',
  '  add("現況 .96 on primary-dark",  "oklch(96% .018 272.314)", pD);',
  '  add("純白 on primary-light", "#ffffff", pL);',
  '  add("純白 on primary-dark",  "#ffffff", pD);',
  '  add("原站 .93 on primary-light", "oklch(93% .034 272.788)", pL);',
  '  add("原站 .93 on primary-dark",  "oklch(93% .034 272.788)", pD);',
  '  out.push(["--- 把深色 primary 調暗（保留 .96 文字）---", 0, "", ""]);',
  '  [56,54,52,50,48,46].forEach((l) => {',
  '    add("content .96 on primary L" + l + "%", "oklch(96% .018 272.314)",',
  '        "oklch(" + l + "% .233 277.117)"); });',
  '',
  '  out.push(["--- (2) kbd 徽章文字 on base-300(淺) ---", 0, "", ""]);',
  '  add("現況 neutral-content", "oklch(92% .004 286.32)", b3L);',
  '  add("改 base-content",      "oklch(21% .006 285.885)", b3L);',
  '',
  '  out.push(["--- (3) footer 連結 on base200(深) ---", 0, "", ""]);',
  '  add("現況 primary-dark", pD, b2D);',
  '  [65,70,72,75,78,80].forEach((l) => {',
  '    add("link L" + l + "%", "oklch(" + l + "% .18 277)", b2D); });',
  '  return out;',
  '})()',
].join("\n");

const r = await send("Runtime.evaluate", { expression: EXPR, returnByValue: true }, S);
const rows = r.result?.result?.value;
if (!rows) { console.log("ERR", JSON.stringify(r).slice(0, 500)); process.exit(1); }
for (const [label, ratio, fg, bg] of rows) {
  if (!ratio) { console.log("\n" + label); continue; }
  const mark = ratio >= 4.5 ? "OK-AA" : (ratio >= 3 ? "~AA-large" : "FAIL");
  console.log(String(ratio).padStart(7), mark.padEnd(10), label.padEnd(38), fg, "on", bg);
}
ws.close();
process.exit(0);
