#!/usr/bin/env node
/* 2026-10-03 診斷 ui-kit.html 在 390x500 下浮層溢出 1136px 的原因
 *
 * 🔴 依 G-11：停止猜測，改成觀察。印出每個浮層與它錨點的實際座標，
 *    以及錨點本身是不是已經溢出視窗了（如果錨點在 x=1400，
 *    浮層跟著它就「正確地」跑到畫面外 —— 那是版面問題不是錨定問題）。
 */
import { spawn } from "node:child_process";
import path from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9371;
const PROFILE = `/tmp/af-diag-${Date.now()}`;
const ROOT = path.resolve(import.meta.dirname, "..");
const PAGE = `file://${ROOT}/bundles/anchor-follow/examples/ui-kit.html`;

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--allow-file-access-from-files",
  "--window-size=1440,900", "about:blank",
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
await send("Emulation.setDeviceMetricsOverride",
  { width: 390, height: 500, deviceScaleFactor: 1, mobile: false }, S);
await send("Page.navigate", { url: PAGE }, S);
await sleep(2500);

const r = await send("Runtime.evaluate", {
  expression: `(async () => {
    const sleep = ms => new Promise(r=>setTimeout(r,ms));
    const out = { viewport: [innerWidth, innerHeight],
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      hasHorizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      items: [] };
    for (const p of document.querySelectorAll("[popover]")) {
      const an = getComputedStyle(p).getPropertyValue("position-anchor");
      let ae=null; for (const e of document.querySelectorAll("*"))
        if (getComputedStyle(e).getPropertyValue("anchor-name")===an){ae=e;break;}
      window.scrollTo(0,0); await sleep(120);
      try { p.showPopover(); } catch { continue; }
      await sleep(350);
      const pr = p.getBoundingClientRect();
      const ar = ae ? ae.getBoundingClientRect() : null;
      const cs = getComputedStyle(p);
      out.items.push({
        id: p.id,
        anchorName: an,
        anchorRect: ar ? [Math.round(ar.x),Math.round(ar.y),Math.round(ar.width),Math.round(ar.height)] : null,
        anchorOffscreenRight: ar ? Math.round(ar.right - innerWidth) : null,
        popRect: [Math.round(pr.x),Math.round(pr.y),Math.round(pr.width),Math.round(pr.height)],
        popOverRight: Math.round(pr.right - innerWidth),
        area: cs.getPropertyValue("position-area"),
        fallbacks: cs.getPropertyValue("position-try-fallbacks").slice(0,60),
        minWidth: cs.minWidth, width: cs.width, maxWidth: cs.maxWidth,
      });
      try { p.hidePopover(); } catch {}
      await sleep(80);
    }
    return out;
  })()`,
  returnByValue: true, awaitPromise: true,
}, S);

console.log(JSON.stringify(r.result?.value, null, 1));
if (r.exceptionDetails) console.log("ERR:", r.exceptionDetails.exception?.description?.slice(0,300));
ws.close();
process.exit(0);
