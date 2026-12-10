#!/usr/bin/env node
/* 2026-10-13 診斷：主張 4/5/7/13 失敗的根因是什麼
 * 🔴 G-11：連續猜測前先觀察。不猜「大概是 specificity」，直接問 CDP
 *    這個元素命中了哪些規則、誰贏了。
 */
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(import.meta.dirname, "..");
const HOME = pathToFileURL(join(ROOT, "bundles/paint-budget/examples/home.html")).href;
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9880 + (process.pid % 100);
const profile = mkdtempSync(join(tmpdir(), "pb-diag-"));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--headless=new", "--no-first-run", "--disable-extensions",
  "--allow-file-access-from-files", "--window-size=1440,900", "about:blank",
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
await S("Runtime.enable"); await S("Page.enable"); await S("DOM.enable"); await S("CSS.enable");

const ev = async (x) => {
  const r = await S("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
  return r.result.value;
};

await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await S("Page.navigate", { url: HOME });
await sleep(1800);

/* ── ① 每個 .pb-defer 的位置與狀態（主張 4/5 選錯樣本？） ── */
console.log("════ ① 六個 .pb-defer 的實際位置與渲染狀態（未捲動，視窗 1440×900）");
const defers = await ev(`(() => [...document.querySelectorAll('.pb-defer')].map((el,i) => {
  const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
  return { i, cls: el.className.replace(/pb-band[^ ]*/g,'').trim().slice(0,46),
    top: Math.round(r.top + scrollY), h: Math.round(r.height),
    cv: s.contentVisibility, cis: s.containIntrinsicSize,
    state: el.getAttribute('data-pb-state'),
    firstChildH: el.firstElementChild ? Math.round(el.firstElementChild.getBoundingClientRect().height) : null,
    scrollH: el.scrollHeight };
}))()`);
for (const d of defers) console.log("   ", JSON.stringify(d));
console.log(`\n   視窗高 900 ⇒ top < 900 的區塊「在視窗附近」，瀏覽器不會跳過它。`);

/* ── ② 抽屜：誰贏了 content-visibility（主張 7/13 的根因） ── */
console.log("\n════ ② .pb-drawer.pb-stash 的 content-visibility 命中了哪些規則（CDP 問的，不是猜的）");
const { root } = await S("DOM.getDocument", { depth: -1 });
const { nodeId } = await S("DOM.querySelector", { nodeId: root.nodeId, selector: ".pb-drawer" });
const matched = await S("CSS.getMatchedStylesForNode", { nodeId });
let n = 0;
for (const m of (matched.matchedCSSRules || [])) {
  const decls = m.rule.style?.cssProperties || [];
  const hit = decls.filter((d) => /content-visibility|transform|width|position|display/.test(d.name));
  if (!hit.length) continue;
  const media = (m.rule.media || []).map((x) => x.text).join(" and ");
  console.log(`   [${++n}] ${m.rule.selectorList.text}${media ? "   @media " + media : ""}`);
  console.log(`        ${hit.map((d) => d.name + ":" + d.value).join("; ")}`);
}
console.log("\n   🔴 CSS 串接：同特異性之下**後載入的贏**。");
console.log("      budget.css 是最後 @import 的 ⇒ `.pb-stash` 贏過");
console.log("      components.css 的 `@media (min-width:45em) .pb-drawer`。");
const final = await ev(`(() => { const el = document.querySelector('.pb-drawer'); const s = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return { cv: s.contentVisibility, transform: s.transform, width: s.width,
           position: s.position, display: s.display, rectW: Math.round(r.width), rectH: Math.round(r.height) }; })()`);
console.log("   computed:", JSON.stringify(final));
console.log(`\n   ⚠️ 連鎖後果：cv=hidden ⇒ 內容不算 ⇒ width:auto 的盒子收成 0`);
console.log(`      ⇒ translateX(100%) 解出 0 ⇒ transform 看起來像 none（matrix 單位矩陣）。`);
console.log(`      🔴 所以桌機上整組導覽連結消失，而 CSS 完全合法、不報錯。`);

sock.close(); reap();
