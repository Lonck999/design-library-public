#!/usr/bin/env node
/* 2026-10-02 取出 utilitybend 兩種 color-scheme 下的 token 解析值
 * 用途：DESIGN.md 的 YAML token 必須對上 captures/utilitybend/computed.json
 *       而那份 capture 是在 **dark** 下抓的（bodyBg #161420）——
 *       🔴 不是我選的，是 UA 決定的，那正是本 bundle 的主張。
 *       所以 YAML 用 dark 的解析值，但 bundle CSS 要用 light-dark() 兩套都給。
 */
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9325;
const PROFILE = `/tmp/ub-tok-${Date.now()}`;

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
const send = (m, p = {}, s) => new Promise((res, rej) => {
  const i = ++id; pend.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result)));
  ws.send(JSON.stringify({ id: i, method: m, params: p, sessionId: s }));
});
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);
const ev = async (x) => {
  const r = await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
};

/* 🔴 light-dark() 的解析值讀不到（getPropertyValue 回字面值）——
   必須把它套到一個真元素的 color 上，讓 UA 解析，再讀回 computed。 */
const PROBE = `(() => {
  const probe = document.createElement('div');
  probe.style.position='fixed'; probe.style.left='-9999px';
  document.body.appendChild(probe);
  const resolve = (expr) => { probe.style.color=''; probe.style.color = expr;
    const v = getComputedStyle(probe).color; return v; };
  /* 🔴 computed 可能是 oklab(...)／color(display-p3 ...)，用 regex 抓數字當 rgb
     會算出垃圾（第一版就踩了，產出 #010014B 這種 7 位數）。
     改成真的畫到 canvas 讀像素 —— 那是瀏覽器自己的轉換。
     ⚠ G-128：每次 fillRect 前必須 clearRect，否則半透明色會疊到前一次的殘留像素上。 */
  const cv = document.createElement('canvas'); cv.width = cv.height = 4;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const toRgba = (cssColor) => {
    ctx.clearRect(0, 0, 4, 4);
    ctx.fillStyle = '#000000';            // 已知基準，用來驗 clearRect 真的清掉了
    ctx.clearRect(0, 0, 4, 4);
    ctx.fillStyle = cssColor;
    ctx.fillRect(0, 0, 4, 4);
    const [r,g,b,a] = ctx.getImageData(1, 1, 1, 1).data;
    return { r, g, b, a: +(a/255).toFixed(3) };
  };
  const names = [
    '--s-color-text','--s-color-text-light','--s-color-text-lightest','--s-color-text-inverse',
    '--s-color-brand-primary','--s-color-brand-primary-light','--s-color-brand-primary-muted',
    '--s-color-brand-primary-dark','--s-color-brand-primary-darkest',
    '--s-color-secondary','--s-color-support',
    '--s-surface-0','--s-surface-1','--s-surface-2','--s-surface-border','--s-surface-contrast',
    '--s-color-link','--s-color-link-hover','--s-color-link-visited','--s-color-divider',
    '--s-color-header-bg','--s-color-footer-bg','--s-surface-card','--s-surface-card-solid',
    '--s-color-highlight','--s-color-highlight-strong','--s-accent-subtle',
    '--c-btn-color','--c-btn-border','--c-btn-stop-1','--c-btn-stop-2',
    '--c-carousel-arrow-bg','--c-carousel-arrow-border','--c-carousel-fade',
    '--s-color-gray-200','--s-color-gray-300','--s-color-gray-700',
  ];
  const out = {};
  for (const n of names) {
    const css = resolve('var(' + n + ')');
    out[n] = { css, rgba: toRgba(css) };
  }
  /* 非顏色 token 直接讀字面值就夠 */
  const lit = {};
  for (const n of ['--s-spacing-1','--s-spacing-2','--s-spacing-3','--s-spacing-4','--s-spacing-5',
                   '--s-spacing-6','--s-spacing-7','--s-spacing-8',
                   '--s-radius-btn','--s-radius-pill','--s-radius-card','--s-radius-sm','--s-radius-md','--s-radius-lg',
                   '--s-font-family-base','--s-font-family-heading','--s-font-family-mono',
                   '--s-font-weight-medium','--s-font-weight-semibold','--s-font-weight-bold',
                   '--s-transition-duration-fast','--s-transition-duration-default','--s-transition-duration-slow',
                   '--s-transition-easing-default','--s-accent-weight',
                   '--s-shadow-subtle','--s-shadow-medium','--s-shadow-elevated']) {
    lit[n] = getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  }
  probe.remove();
  return { resolved: out, literal: lit,
           usedScheme: getComputedStyle(document.documentElement).colorScheme,
           bodyBg: getComputedStyle(document.body).backgroundColor };
})()`;

const res = {};
for (const scheme of ["light", "dark"]) {
  await send("Emulation.setEmulatedMedia",
    { features: [{ name: "prefers-color-scheme", value: scheme }] }, sessionId);
  await send("Page.navigate", { url: "https://api.example.com/" }, sessionId);
  await new Promise((r) => setTimeout(r, 3000));
  res[scheme] = await ev(PROBE);
}

const toHex = (v) => {
  if (!v || !v.rgba) return String(v);
  const { r, g, b, a } = v.rgba;
  const hex = "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0").toUpperCase()).join("");
  return a < 0.999 ? `${hex}/${a}` : hex;
};

console.log(`usedScheme light=${res.light.usedScheme} dark=${res.dark.usedScheme}`);
console.log(`bodyBg     light=${res.light.bodyBg}  dark=${res.dark.bodyBg}`);
console.log(`\n${"token".padEnd(34)} ${"light".padEnd(26)} dark`);
console.log("-".repeat(92));
for (const k of Object.keys(res.light.resolved)) {
  const L = toHex(res.light.resolved[k]), D = toHex(res.dark.resolved[k]);
  console.log(`${k.padEnd(34)} ${(L + " ").padEnd(26)} ${D}${L === D ? "   ⚠同值" : ""}`);
}
console.log("\n=== 非顏色 token（兩模式相同）===");
for (const [k, v] of Object.entries(res.light.literal)) console.log(`${k.padEnd(34)} ${v}`);

writeFileSync(new URL("./_ub-tokens-2026-10-02.json", import.meta.url),
  JSON.stringify({ light: res.light, dark: res.dark }, null, 2));
console.log("\n→ scripts/_ub-tokens-2026-10-02.json");
ws.close(); kill();
