#!/usr/bin/env node
/* 2026-10-02 驗證 probe-theme.mjs 的 dualTheme=False 是誤判
 * 🔴 probe-theme 只找 prefers-color-scheme；本站 0 處使用它，
 *    改用 color-scheme + light-dark() —— 由 UA 解析哪一支。
 *    CDP 的 Emulation.setEmulatedMedia prefers-color-scheme 對 light-dark() 有效
 *    （它讀的是 used color-scheme，而 color-scheme:light dark 會跟隨系統偏好）。
 *
 * 判準：同一元素在 light / dark 兩輪的 computed 顏色**真的不同**才算雙主題。
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9324;
const PROFILE = `/tmp/ub-theme-${Date.now()}`;
const URL_ = process.argv[2] || "https://api.example.com/";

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
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);
const ev = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
};

const PROBE = `(() => {
  const g = (sel, prop) => { const e = document.querySelector(sel); if (!e) return null;
    return getComputedStyle(e)[prop]; };
  const rv = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  return {
    usedColorScheme: getComputedStyle(document.documentElement).colorScheme,
    bodyBg: g('body','backgroundColor'), bodyColor: g('body','color'),
    headerBg: g('.header','backgroundColor'),
    cardBg: g('.article-preview','backgroundColor'),
    linkColor: g('a','color'),
    btnColor: g('.btn','color'), btnBorder: g('.btn','borderTopColor'),
    sText:  rv('--s-color-text'), sSurf0: rv('--s-surface-0'),
    sLink:  rv('--s-color-link'), cBtn: rv('--c-btn-color'),
    carouselArrowBg: rv('--c-carousel-arrow-bg'),
  };
})()`;

const rounds = {};
for (const scheme of ["light", "dark"]) {
  await send("Emulation.setEmulatedMedia",
    { features: [{ name: "prefers-color-scheme", value: scheme }] }, sessionId);
  await send("Page.navigate", { url: URL_ }, sessionId);
  await new Promise((r) => setTimeout(r, 3000));
  rounds[scheme] = await ev(PROBE);
}

const keys = Object.keys(rounds.light);
let diff = 0;
console.log(`\n${URL_}`);
console.log(`${"欄位".padEnd(20)} ${"light".padEnd(42)} dark`);
console.log("-".repeat(110));
for (const k of keys) {
  const a = String(rounds.light[k]), b = String(rounds.dark[k]);
  const same = a === b;
  if (!same) diff++;
  console.log(`${(same ? "  " : "🔸") + k.padEnd(18)} ${a.slice(0, 42).padEnd(42)} ${b.slice(0, 42)}`);
}
console.log("-".repeat(110));
console.log(`不同的欄位：${diff}/${keys.length}`);
console.log(diff >= Math.ceil(keys.length * 0.6)
  ? `✅ 真的是雙主題（probe-theme.mjs 的 dualTheme=False 是誤判 —— 它只找 prefers-color-scheme，本站 0 處）`
  : `❌ 不是雙主題（只有 ${diff} 個欄位變）`);

ws.close(); kill();
process.exit(diff >= Math.ceil(keys.length * 0.6) ? 0 : 1);
