#!/usr/bin/env node
/* 2026-10-03 daisy-anchor：寫 bundle 前把「要寫進 DESIGN.md 的每個主張」逐一量出來
 *
 * 🔴 G-7：verify/audit/check-bundles 只驗內部一致，不驗來源正確。
 *    所以凡是會寫進 README/DESIGN.md 的句子，這裡都要有一個對應的數字。
 *
 * 量五件事：
 *   1. 錨點配對表：哪個觸發器 produce 哪個 anchor-name，哪個浮層 consume 它
 *   2. 🔴 錨定追隨：逐個浮層打開 → 捲動 → 位移必須與觸發器相等
 *   3. 🔴 退路（position-try）到底有沒有：computed 查 + 窄視窗擠壓測試
 *   4. 三種開法並存：[popover] / <details> / <dialog> 各自的錨定狀況 + top layer
 *   5. 雙主題：data-theme 切換後的 computed 色（probe-theme 報 dualTheme:false 要驗）
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9341;
const PROFILE = `/tmp/da-claims-${Date.now()}`;
const URL_ = process.argv[2] || "https://api.example.com/components/dropdown/";

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "about:blank",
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
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id; pend.set(i, (m) => (m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)));
  ws.send(JSON.stringify({ id: i, method, params, sessionId }));
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId: S } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Page.enable", {}, S);
await send("Runtime.enable", {}, S);
await send("Log.enable", {}, S);
await send("Page.navigate", { url: URL_ }, S);
await sleep(9000);

const ev = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }, S);
  if (r.exceptionDetails) return { __err: r.exceptionDetails.exception?.description };
  return r.result?.value;
};
const J = (x) => JSON.stringify(x, null, 1);

console.log("URL:", await ev("location.href"));

/* 1. 錨點配對表 */
console.log("\n#### 1. 錨點配對（producer -> consumer）");
console.log(J(await ev(`(() => {
  const producers = [], consumers = [];
  const d = (e) => e.tagName.toLowerCase() + (typeof e.className === "string" && e.className
    ? "." + e.className.trim().split(/\\s+/).slice(0,3).join(".") : "");
  for (const el of document.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    const an = cs.getPropertyValue("anchor-name");
    const pa = cs.getPropertyValue("position-anchor");
    const ar = cs.getPropertyValue("position-area");
    if (an && an !== "none")
      producers.push({ el: d(el), name: an, text: (el.textContent||"").trim().slice(0,24) });
    if (pa && !["auto","implicit","normal",""].includes(pa))
      consumers.push({ el: d(el), anchor: pa, area: ar, pos: cs.position,
                       zIndex: cs.zIndex, isPopover: el.hasAttribute("popover") });
  }
  const areaHist = {};
  for (const el of document.querySelectorAll("*")) {
    const ar = getComputedStyle(el).getPropertyValue("position-area");
    if (ar && ar !== "none" && ar !== "") areaHist[ar] = (areaHist[ar]||0)+1;
  }
  const names = new Set(producers.map(p=>p.name));
  return { producers, consumers,
           consumersWithLiveAnchor: consumers.filter(c=>names.has(c.anchor)).length,
           consumersOrphan: consumers.filter(c=>!names.has(c.anchor)).map(c=>c.anchor),
           positionAreaHistogram: areaHist };
})()`)));

/* 2. 錨定追隨 */
console.log("\n#### 2. 錨定追隨實測（每個浮層：開 -> 捲 120px -> 位移須等於錨點）");
console.log(J(await ev(`(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const out = [];
  const pops = [...document.querySelectorAll("[popover]")];
  for (const p of pops) {
    const trig = document.querySelector('[popovertarget="' + (p.id||"\\u0000") + '"]');
    const anchorName = getComputedStyle(p).getPropertyValue("position-anchor");
    let anchorEl = null;
    if (anchorName) for (const e of document.querySelectorAll("*"))
      if (getComputedStyle(e).getPropertyValue("anchor-name") === anchorName) { anchorEl = e; break; }
    const ref = anchorEl || trig;
    window.scrollTo(0,0); await sleep(200);
    try { p.showPopover(); } catch(e) { out.push({ id:p.id||null, err:String(e).slice(0,60) }); continue; }
    await sleep(350);
    const r1 = p.getBoundingClientRect(), a1 = ref ? ref.getBoundingClientRect() : null;
    window.scrollBy(0,120); await sleep(400);
    const r2 = p.getBoundingClientRect(), a2 = ref ? ref.getBoundingClientRect() : null;
    const dP = [Math.round(r2.x-r1.x), Math.round(r2.y-r1.y)];
    const dA = a1&&a2 ? [Math.round(a2.x-a1.x), Math.round(a2.y-a1.y)] : null;
    const gap = a1 ? { popTop_minus_anchorBottom: Math.round(r1.top - a1.bottom),
                       popLeft_minus_anchorLeft: Math.round(r1.left - a1.left),
                       popRight_minus_anchorRight: Math.round(r1.right - a1.right) } : null;
    out.push({ id: p.id||null, anchorName, anchorFound: !!anchorEl,
      area: getComputedStyle(p).getPropertyValue("position-area"),
      size: [Math.round(r1.width), Math.round(r1.height)],
      popMovedBy: dP, anchorMovedBy: dA,
      FOLLOWS: dA ? (dP[0]===dA[0] && dP[1]===dA[1]) : null,
      gapToAnchor: gap });
    try { p.hidePopover(); } catch {}
    await sleep(120);
  }
  return { popoverCount: pops.length, results: out };
})()`)));

/* 3. 退路 */
console.log("\n#### 3. 退路（position-try）：computed 查 + 擠壓測試");
console.log(J(await ev(`(() => {
  const o = [];
  for (const el of document.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    const a = cs.getPropertyValue("position-try-fallbacks");
    const b = cs.getPropertyValue("position-try-order");
    if ((a && a !== "none" && a!=="") || (b && b!=="normal" && b!==""))
      o.push({ el: el.tagName.toLowerCase(), fallbacks: a, order: b });
  }
  const cssHasAtRule = [...document.styleSheets].some(s => {
    try { return [...s.cssRules].some(r => (r.cssText||"").includes("@position-try")); } catch { return false; }
  });
  return { computedWithFallbacks: o.length, sample: o.slice(0,5),
           cssHasPositionTryAtRule: cssHasAtRule,
           supportsFallbacks: CSS.supports("position-try-fallbacks","flip-block") };
})()`)));

await send("Emulation.setDeviceMetricsOverride",
  { width: 420, height: 420, deviceScaleFactor: 1, mobile: false }, S);
await sleep(900);
console.log("  -> 420x420 擠壓後（有退路的話浮層會翻邊／改貼另一側）");
console.log(J(await ev(`(async () => {
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  const p = document.querySelector("[popover]");
  if (!p) return { skip: "no popover" };
  window.scrollTo(0,0); await sleep(200);
  try { p.showPopover(); } catch(e){ return { err:String(e).slice(0,60) }; }
  await sleep(500);
  const r = p.getBoundingClientRect();
  const an = getComputedStyle(p).getPropertyValue("position-anchor");
  let ae=null; for (const e of document.querySelectorAll("*"))
    if (getComputedStyle(e).getPropertyValue("anchor-name")===an){ae=e;break;}
  const a = ae ? ae.getBoundingClientRect() : null;
  return { viewport:[innerWidth,innerHeight],
    pop:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],
    anchor: a?[Math.round(a.x),Math.round(a.y),Math.round(a.width),Math.round(a.height)]:null,
    popBelowAnchor: a ? r.top >= a.bottom - 2 : null,
    overflowsRight: Math.round(r.right - innerWidth),
    overflowsBottom: Math.round(r.bottom - innerHeight) };
})()`)));
await send("Emulation.clearDeviceMetricsOverride", {}, S);
await sleep(600);

/* 4. 三種開法 */
console.log("\n#### 4. 三種開法並存（popover / details / dialog）與 top layer");
console.log(J(await ev(`(() => {
  const d = (e) => e.tagName.toLowerCase() + (typeof e.className==="string"&&e.className
    ? "."+e.className.trim().split(/\\s+/).slice(0,3).join(".") : "");
  const anchored = (e) => {
    const cs = getComputedStyle(e);
    return { anchor: cs.getPropertyValue("position-anchor"),
             area: cs.getPropertyValue("position-area"),
             pos: cs.position, zIndex: cs.zIndex };
  };
  return {
    popover: [...document.querySelectorAll("[popover]")].map(e=>({el:d(e),id:e.id||null,...anchored(e)})),
    detailsDropdowns: [...document.querySelectorAll("details")].map(e=>{
      const c = e.querySelector(".dropdown-content, ul, div");
      return { el:d(e), ...anchored(e), contentAnchored: c?anchored(c):null };
    }),
    dialogs: [...document.querySelectorAll("dialog")].map(e=>({el:d(e),...anchored(e)})),
    dropdownCount: document.querySelectorAll(".dropdown").length,
    zIndexOnDropdowns: [...new Set([...document.querySelectorAll(".dropdown,[popover]")]
      .map(e=>getComputedStyle(e).zIndex))],
  };
})()`)));

/* 5. 雙主題 */
console.log("\n#### 5. 雙主題實測（probe-theme 報 dualTheme:false）");
console.log(J(await ev(`(async () => {
  const sleep = ms=>new Promise(r=>setTimeout(r,ms));
  const probe = () => {
    const root = document.documentElement, body = document.body;
    const card = document.querySelector(".dropdown-content, .menu, .card") || body;
    const g = (e,p) => getComputedStyle(e).getPropertyValue(p).trim();
    return { dataTheme: root.getAttribute("data-theme"),
      htmlColorScheme: g(root,"color-scheme"),
      bodyBg: g(body,"background-color"), bodyColor: g(body,"color"),
      base100: g(root,"--color-base-100"), base200: g(root,"--color-base-200"),
      baseContent: g(root,"--color-base-content"), primary: g(root,"--color-primary"),
      cardBg: g(card,"background-color") };
  };
  const before = probe();
  document.documentElement.setAttribute("data-theme","dark");
  await sleep(500);
  const after = probe();
  const changed = Object.keys(before).filter(k => before[k] !== after[k]);
  document.documentElement.setAttribute("data-theme", before.dataTheme || "light");
  return { before, after, CHANGED_FIELDS: changed, changedCount: changed.length };
})()`)));

ws.close();
process.exit(0);
