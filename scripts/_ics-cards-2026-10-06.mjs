#!/usr/bin/env node
/* 2026-10-06 診斷：ics.media 的 cards 為什麼是 0
 *
 * 🔴 G-11 第 1 條：卡住時先觀察，不要連續猜。
 *    capture.mjs 的卡片候選有三條路（byCls / byTag / byGroup≥3 兄弟），
 *    而 page.html 裡 .entry 有 74 個、.sc 有 8 個 —— 照理 byGroup 該命中。
 *    所以問題在**候選之後的那道濾網**，但是哪一條要量出來，不是推。
 *
 *    濾網四條（capture.mjs:777-783）：
 *      vis(el) / isThirdParty(el) / 尺寸 w>120 && h>60 / 底色或邊框或陰影
 *
 * 🔴 本 repo 用 CDP 直連，不是 playwright（playwright 沒裝）。
 * 🔴 含 exit handler（LESSONS §十三：55 支 .mjs 全無，留下永生瀏覽器且完全靜默）。
 *
 * 用法：node scripts/_ics-cards-2026-10-06.mjs
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9341;
const PROFILE = `/tmp/ics-cards-${Date.now()}`;
const URL_ = process.argv[2] || "https://api.example.com/";

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "about:blank",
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

await send("Page.navigate", { url: URL_ }, sessionId);
await new Promise((r) => setTimeout(r, 3500));
await evalJs(`new Promise(r=>{let y=0;const s=setInterval(()=>{window.scrollTo(0,y+=900);if(y>document.body.scrollHeight){clearInterval(s);window.scrollTo(0,0);r(1)}},90)})`);
await new Promise((r) => setTimeout(r, 1500));

const out = await evalJs(`(() => {
  const isTransparent = (c) =>
    !c || c === 'transparent' || /rgba\\([^)]*,\\s*0(\\.0+)?\\)$/.test(c.replace(/\\s/g, ''));
  const vis = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const report = [];
  for (const sel of ['.entry', '.sc', '.tutorial', '.youtube-card', '.category-list-item']) {
    const els = [...document.querySelectorAll(sel)];
    const rows = els.slice(0, 4).map((el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        cls: String(el.className).slice(0, 34),
        tag: el.tagName.toLowerCase(),
        size: Math.round(r.width) + 'x' + Math.round(r.height),
        vis: vis(el),
        bg: s.backgroundColor,
        borderTop: s.borderTopWidth,
        shadow: s.boxShadow.slice(0, 26),
        passSize: r.width > 120 && r.height > 60,
        passPaint: !isTransparent(s.backgroundColor) ||
                   parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none',
      };
    });
    report.push({ sel, total: els.length, rows });
  }
  return report;
})()`);

for (const g of out) {
  console.log(`\n===== ${g.sel}  共 ${g.total} 個 =====`);
  for (const r of g.rows) {
    const verdict =
      !r.vis ? "🔴 被 vis 擋" :
      !r.passSize ? "🔴 被尺寸擋" :
      !r.passPaint ? "🔴 被「有底色/邊框/陰影」擋" : "✅ 會進 cards";
    console.log(
      `  ${(r.tag + "." + r.cls).padEnd(36)} ${r.size.padEnd(11)} bg=${r.bg.padEnd(22)} ` +
      `border=${r.borderTop.padEnd(5)} shadow=${r.shadow.padEnd(8)} → ${verdict}`
    );
  }
}

ws.close();
process.exit(0);
