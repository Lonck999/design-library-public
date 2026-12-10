#!/usr/bin/env node
/* 2026-10-03 daisyUI dropdown 頁的錨定定位「線上渲染」實測
 *
 * 🔴 G-121：CSS 裡有那個特徵，不代表線上渲染得出來。
 *    靜態 CSS 掃到 anchor-name=5 / position-anchor=4 / position-area=7，
 *    但要確認的是：**瀏覽器真的用錨定算出位置了嗎**。
 *
 * 量三件事（都是 computed，不是原始碼）：
 *   1. 有哪些元素 computed 出非 none 的 anchor-name / position-anchor / position-area
 *   2. popover 打開後，它的位置是不是跟著觸發器走
 *      —— 把觸發器捲到不同位置，浮層的 rect 必須跟著變
 *   3. 浮層的 z-index / position 值（錨定 + top layer 的話不需要 z-index）
 */
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL_ = process.argv[2] || "https://api.example.com/components/dropdown/";
const CHROME =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), "dl-anchor-"));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  "--headless=new",
  "--no-first-run",
  "--window-size=1440,900",
  "about:blank",
], { stdio: "ignore" });

/* 🔴 一定要有 exit handler（KNOWN-ISSUES：55 支 .mjs 都沒有，留下永生瀏覽器） */
const kill = () => { try { chrome.kill("SIGKILL"); } catch {} };
process.on("exit", kill);
process.on("SIGINT", () => { kill(); process.exit(130); });
process.on("SIGTERM", () => { kill(); process.exit(143); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return (await r.json()).webSocketDebuggerUrl;
    } catch { await sleep(250); }
  }
  throw new Error("Chrome 沒起來");
}

/* Node 內建全域 WebSocket，不需要 ws 套件（沿用 _ub-theme-2026-10-02.mjs 的做法） */
const sock = new WebSocket(await wsUrl());
await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });

let id = 0;
const waiters = new Map();
sock.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && waiters.has(d.id)) { waiters.get(d.id)(d); waiters.delete(d.id); }
};const send = (method, params = {}, sessionId) =>
  new Promise((res) => {
    const i = ++id;
    waiters.set(i, res);
    sock.send(JSON.stringify({ id: i, method, params, sessionId }));
  });

const { result: { targetId } } = await send("Target.createTarget", { url: "about:blank" });
const { result: { sessionId } } = await send("Target.attachToTarget", { targetId, flatten: true });
const S = sessionId;
await send("Page.enable", {}, S);
await send("Runtime.enable", {}, S);
await send("Log.enable", {}, S);   /* 🔴 KNOWN-ISSUES：先開 log，坑都是開了才看到 */
await send("Page.navigate", { url: URL_ }, S);
await sleep(9000);

const ev = async (expr) => {
  const r = await send("Runtime.evaluate", {
    expression: expr, returnByValue: true, awaitPromise: true,
  }, S);
  if (r.result?.exceptionDetails) {
    return { __err: r.result.exceptionDetails.exception?.description };
  }
  return r.result?.result?.value;
};

console.log("URL:", await ev("location.href"));
console.log("TITLE:", await ev("document.title"));

/* ── 1. computed 層面真的有錨定嗎 ───────────────────────── */
const comp = await ev(`(() => {
  const out = { anchorName: [], positionAnchor: [], positionArea: [], positionTry: [] };
  const all = document.querySelectorAll("*");
  for (const el of all) {
    const cs = getComputedStyle(el);
    const an = cs.getPropertyValue("anchor-name");
    const pa = cs.getPropertyValue("position-anchor");
    const par = cs.getPropertyValue("position-area");
    const pt = cs.getPropertyValue("position-try-fallbacks") || cs.getPropertyValue("position-try");
    const tag = el.tagName.toLowerCase() + (el.className && typeof el.className === "string"
      ? "." + el.className.trim().split(/\\s+/).slice(0,3).join(".") : "");
    if (an && an !== "none") out.anchorName.push([tag, an]);
    if (pa && pa !== "auto" && pa !== "implicit" && pa !== "") out.positionAnchor.push([tag, pa]);
    if (par && par !== "none" && par !== "") out.positionArea.push([tag, par]);
    if (pt && pt !== "none" && pt !== "") out.positionTry.push([tag, pt]);
  }
  out.total = all.length;
  out.supports = {
    anchorName: CSS.supports("anchor-name", "--x"),
    positionArea: CSS.supports("position-area", "top"),
    positionTry: CSS.supports("position-try-fallbacks", "flip-block"),
  };
  return out;
})()`);
console.log("\n=== computed 錨定（真渲染）===");
console.log("DOM 元素總數:", comp.total, " CSS.supports:", JSON.stringify(comp.supports));
for (const k of ["anchorName", "positionAnchor", "positionArea", "positionTry"]) {
  console.log(`  ${k}: ${comp[k].length} 個`);
  comp[k].slice(0, 6).forEach(([t, v]) => console.log(`      ${t}  →  ${v}`));
}

/* ── 2. popover / dialog 在 DOM 裡的狀況 ─────────────────── */
const pops = await ev(`(() => {
  const ps = [...document.querySelectorAll("[popover]")];
  return {
    count: ps.length,
    sample: ps.slice(0, 8).map(p => ({
      tag: p.tagName.toLowerCase(),
      popover: p.getAttribute("popover"),
      cls: (p.className||"").toString().slice(0,60),
      anchorAttr: p.getAttribute("anchor") || null,
      positionAnchor: getComputedStyle(p).getPropertyValue("position-anchor"),
      positionArea: getComputedStyle(p).getPropertyValue("position-area"),
      zIndex: getComputedStyle(p).zIndex,
      position: getComputedStyle(p).position,
    })),
    dialogs: document.querySelectorAll("dialog").length,
    details: document.querySelectorAll("details").length,
  };
})()`);
console.log("\n=== popover / top layer ===");
console.log(JSON.stringify(pops, null, 2));

/* ── 3. 🔴 最關鍵：打開浮層，移動觸發器，浮層位置要跟著變 ──── */
const follow = await ev(`(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const p = document.querySelector("[popover]");
  if (!p) return { skip: "沒有 popover 元素" };
  /* 找觸發器：popovertarget 指向它的按鈕 */
  const btn = document.querySelector('[popovertarget="' + (p.id||"") + '"]')
           || p.previousElementSibling;
  try { p.showPopover(); } catch(e) { return { err: String(e) }; }
  await sleep(400);
  const r1 = p.getBoundingClientRect();
  const b1 = btn ? btn.getBoundingClientRect() : null;
  /* 捲動：錨定定位的浮層會跟著觸發器走 */
  window.scrollBy(0, 180);
  await sleep(500);
  const r2 = p.getBoundingClientRect();
  const b2 = btn ? btn.getBoundingClientRect() : null;
  return {
    popId: p.id, btnTag: btn ? btn.tagName.toLowerCase() : null,
    before: { pop: [Math.round(r1.x), Math.round(r1.y)], btn: b1 ? [Math.round(b1.x), Math.round(b1.y)] : null },
    after:  { pop: [Math.round(r2.x), Math.round(r2.y)], btn: b2 ? [Math.round(b2.x), Math.round(b2.y)] : null },
    popMovedBy: [Math.round(r2.x - r1.x), Math.round(r2.y - r1.y)],
    btnMovedBy: b1 && b2 ? [Math.round(b2.x - b1.x), Math.round(b2.y - b1.y)] : null,
  };
})()`);
console.log("\n=== 🔴 錨定追隨實測（捲動 180px，浮層位移必須等於觸發器位移）===");
console.log(JSON.stringify(follow, null, 2));

/* ── 4. 第一方 CSS 佔比 ─────────────────────────────────── */
const sheets = await ev(`(() => {
  const o = location.origin; let fp=0, off=0; const hosts=new Set();
  for (const s of document.styleSheets) {
    let n=0; try { n = s.cssRules.length; } catch { n = -1; }
    if (!s.href) { fp += Math.max(n,0); continue; }
    if (new URL(s.href).origin === o) fp += Math.max(n,0);
    else { off += Math.max(n,0); hosts.add(new URL(s.href).hostname); }
  }
  return { firstPartyRules: fp, offsiteRules: off, offsiteHosts: [...hosts] };
})()`);
console.log("\n=== CSS 來源 ===");
console.log(JSON.stringify(sheets));

sock.close();
process.exit(0);
