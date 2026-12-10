#!/usr/bin/env node
/* 2026-10-04 capline-trim 擷取衛生檢查（G-7 的程式化版本）
 *
 * 🔴 為什麼要寫這支：G-7 的交付前檢查第 3 條是「打開 viewport.png 用眼睛看
 *    有沒有 modal／遮罩／聊天機器人」。本次是 cron 執行、我沒有視覺能力，
 *    所以改用 DOM 探測取代目視，並在報告裡講明這是探測不是目視
 *    （推論就寫推論，量到的才寫實測 —— G-7 下半段）。
 *
 * 另查兩件 capture 露出的疑點：
 *   ① meta 的 page.lang = zh-Hans —— headless 取到簡中本地化版，
 *      對「字型度量決定留白」這種主題是致命的（CJK 字型沒有 cap height，
 *      1cap 的解析值會完全不同），必須查清楚英文版的 computed 是否一致
 *   ② cards 10 個裡 7 個是 .Testimonials-face（頭像圖不是卡片），
 *      真卡片只有 3 個 —— 剛好踩在 G-7「卡片 <3 要停下來查」的邊界
 *
 * 用法：node scripts/_ct-hygiene-2026-10-04.mjs
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), "ct-hyg-"));

const chrome = spawn(
  CHROME,
  [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "--headless=new",
    "--no-first-run",
    "--no-default-browser-check",
    "--window-size=1440,900",
    "about:blank",
  ],
  { stdio: "ignore" }
);

/* 🔴 55 支 spawn Chrome 的 .mjs 全無 exit handler → 留下永生瀏覽器且完全靜默
 *    （headless_chrome_reaper 的事故）。這裡三個訊號都掛上。 */
const cleanup = () => {
  try { chrome.kill("SIGKILL"); } catch {}
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
};
process.on("exit", cleanup);
process.on("SIGINT", () => { cleanup(); process.exit(130); });
process.on("SIGTERM", () => { cleanup(); process.exit(143); });
process.on("uncaughtException", (e) => { console.error(e); cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return (await r.json()).webSocketDebuggerUrl;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error("Chrome 沒起來");
}

const wurl = await wsUrl();
const ws = new WebSocket(wurl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pend = new Map();
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
});
const send = (method, params = {}, sessionId) =>
  new Promise((res) => {
    const i = ++id;
    pend.set(i, (m) => (m.error ? res({ __err: m.error }) : res(m.result)));
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Page.enable", {}, sessionId);
await send("Runtime.enable", {}, sessionId);
/* 🔴 debug 前先 Log.enable + Runtime.enable —— 兩個 CDP 坑都是開了 log 才一眼看到真因 */
await send("Log.enable", {}, sessionId);

const PROBE = `(() => {
  const vis = (el) => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.01
      && r.width > 1 && r.height > 1;
  };
  const out = { overlays: [], topLayer: [], iframes: [], bodyScrollLock: null,
                lang: document.documentElement.lang, metrics: {}, cards: {}, fonts: {} };

  const vw = innerWidth, vh = innerHeight;
  for (const el of document.querySelectorAll('*')) {
    if (!vis(el)) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    const pos = s.position, z = parseInt(s.zIndex) || 0;
    const area = (r.width * r.height) / (vw * vh);
    const big = (pos === 'fixed' || pos === 'sticky') && area > 0.25;
    const hiZ = z >= 1000 && (pos === 'fixed' || pos === 'absolute') && area > 0.02;
    if (big || hiZ) out.overlays.push({
      tag: el.tagName, cls: (el.className || '').toString().slice(0, 70),
      pos, z, areaPct: +(area * 100).toFixed(1),
      text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 60),
    });
  }

  for (const el of document.querySelectorAll('dialog[open], [popover]')) {
    let open = el.tagName === 'DIALOG' ? el.hasAttribute('open') : false;
    try { open = open || el.matches(':popover-open'); } catch {}
    if (open) out.topLayer.push({ tag: el.tagName, cls: (el.className||'').toString().slice(0,60) });
  }

  for (const f of document.querySelectorAll('iframe'))
    if (vis(f)) out.iframes.push({ src: (f.src||'').slice(0,80), cls:(f.className||'').toString().slice(0,50) });

  const bs = getComputedStyle(document.body);
  out.bodyScrollLock = { overflow: bs.overflow, position: bs.position };

  const measure = (host) => {
    const cs = getComputedStyle(host);
    const d = document.createElement('div');
    d.style.fontFamily = cs.fontFamily;
    d.style.fontSize = cs.fontSize;
    d.style.lineHeight = cs.lineHeight;
    d.style.position='absolute'; d.style.visibility='hidden'; d.style.left='-9999px';
    document.body.appendChild(d);
    const unit = (u) => { d.style.height = '1'+u; const v = d.getBoundingClientRect().height; return +v.toFixed(3); };
    const r = { fontSize: cs.fontSize, lineHeight: cs.lineHeight,
                family: cs.fontFamily.slice(0, 80),
                cap: unit('cap'), ex: unit('ex'), ch: unit('ch'), lh: unit('lh'), rem: unit('rem') };
    d.remove();
    return r;
  };
  out.metrics.body = measure(document.body);
  const h1 = document.querySelector('h1'); if (h1) out.metrics.h1 = measure(h1);
  const p = document.querySelector('p');  if (p)  out.metrics.p  = measure(p);

  const tb = [];
  for (const sel of ['body','h1','h2','p','.Button','nav a']) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const s = getComputedStyle(el);
    tb.push({ sel, textBoxTrim: s.getPropertyValue('text-box-trim'),
                   textBoxEdge: s.getPropertyValue('text-box-edge') });
  }
  out.textBox = tb;

  out.cards = { testimonialsFace: document.querySelectorAll('.Testimonials-face').length,
    testimonial: document.querySelectorAll('.Testimonial').length,
    highlight: document.querySelectorAll('[class*="Highlight-"]').length };

  try {
    out.fonts.loaded = [...document.fonts].filter(f=>f.status==='loaded')
      .map(f=>f.family+' '+f.weight).slice(0,12);
  } catch {}
  return out;
})()`;

async function run(target, emulateLang) {
  if (emulateLang) {
    await send("Emulation.setLocaleOverride", { locale: emulateLang }, sessionId);
    await send("Network.enable", {}, sessionId);
    await send("Network.setExtraHTTPHeaders",
      { headers: { "Accept-Language": emulateLang } }, sessionId);
  }
  await send("Page.navigate", { url: target }, sessionId);
  await new Promise((r) => setTimeout(r, 6000));
  await send("Runtime.evaluate",
    { expression: "window.scrollTo(0, document.body.scrollHeight)" }, sessionId);
  await new Promise((r) => setTimeout(r, 1500));
  await send("Runtime.evaluate", { expression: "window.scrollTo(0,0)" }, sessionId);
  await new Promise((r) => setTimeout(r, 1200));
  const res = await send("Runtime.evaluate",
    { expression: PROBE, returnByValue: true, awaitPromise: true }, sessionId);
  if (res.__err || res.exceptionDetails) {
    console.log("  ❌", JSON.stringify(res.__err || res.exceptionDetails).slice(0, 500));
    return null;
  }
  return res.result.value;
}

for (const [label, target, lang] of [
  ["預設（headless 取到什麼）", "https://api.example.com/", null],
  ["強制 en-US", "https://api.example.com/", "en-US"],
]) {
  console.log(`\n${"=".repeat(70)}\n${label}  ${target}`);
  const o = await run(target, lang);
  if (!o) continue;
  console.log(`  html lang = ${o.lang}`);
  console.log(`  body scroll = ${JSON.stringify(o.bodyScrollLock)}`);
  console.log(`  🔴 遮罩候選 (${o.overlays.length})`);
  o.overlays.forEach((x) =>
    console.log(`     ${x.tag}.${x.cls} pos=${x.pos} z=${x.z} 佔視窗${x.areaPct}%  "${x.text}"`)
  );
  console.log(`  🔴 top layer (${o.topLayer.length}) ${JSON.stringify(o.topLayer)}`);
  console.log(`  iframe (${o.iframes.length}) ${JSON.stringify(o.iframes)}`);
  console.log(`  卡片樣本 ${JSON.stringify(o.cards)}`);
  console.log(`  text-box computed:`);
  (o.textBox||[]).forEach((t) => console.log(`     ${t.sel}: trim="${t.textBoxTrim}" edge="${t.textBoxEdge}"`));
  console.log(`  🔴 度量單位解析值（本主題的命脈）:`);
  for (const [k, v] of Object.entries(o.metrics))
    console.log(`     ${k}: ${v.fontSize}/${v.lineHeight} [${v.family}]`,
      `1cap=${v.cap} 1ex=${v.ex} 1ch=${v.ch} 1lh=${v.lh} 1rem=${v.rem}`);
  console.log(`  已載入字型: ${JSON.stringify(o.fonts.loaded)}`);
}

cleanup();
process.exit(0);
