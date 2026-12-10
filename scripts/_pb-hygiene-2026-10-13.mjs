#!/usr/bin/env node
/* 2026-10-13 paint-budget 擷取衛生 ＋ G-7 樣本健康追根因
 *
 * 🔴 為什麼需要這支：capture 報 buttons=4（<5）與 cards=0（<3），
 *    G-7 的交付前檢查要求「停下來查，不要往下做」。
 *    而「濾網壞掉的 0」與「這個站真的沒有卡片」在 sampleHealth 裡長得一樣
 *    （KNOWN-ISSUES 2026-10-06 那條的核心），所以必須逐條量。
 *
 * 🔴 另外本次是 cron 執行，我沒有視覺能力，無法照 G-7 第 3 條
 *    「打開 viewport.png 用眼睛看有沒有 modal/遮罩/聊天機器人」。
 *    改用 DOM 探測（capline-trim 的 _ct-hygiene 先例），
 *    並依 G-7 下半段標明「這是探測不是目視」。
 *
 * 用法：node scripts/_pb-hygiene-2026-10-13.mjs
 */
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL_ = "https://api.example.com/";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9400 + (process.pid % 300);
const profile = mkdtempSync(join(tmpdir(), "pb-hyg-"));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });

/* 🔴 55 支 spawn Chrome 的 .mjs 全無 exit handler ⇒ 永生瀏覽器且完全靜默
 *    （scripts/LESSONS.md §十三，實測 75 行程 / 10.7GB / 最久 12 天）*/
let killed = false;
const reap = () => { if (!killed) { killed = true; try { chrome.kill("SIGKILL"); } catch {} } };
process.on("exit", reap);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { reap(); process.exit(1); });
/* 🔴 不可把錯誤吞掉只 exit(1)（G-98 同型：catch 只印 e.message 把 stack 吞掉）——
 *    那會讓「腳本壞了」長得跟「沒抓到」一模一樣，而本輪第一次跑就踩到：
 *    exit=1 但 stdout 完全空白。必須印出 stack。 */
process.on("uncaughtException", (e) => { console.error("🔴 uncaught:", e?.stack || e); reap(); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error("🔴 unhandled:", e?.stack || e); reap(); process.exit(1); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      return (await r.json()).webSocketDebuggerUrl;
    } catch { await sleep(250); }
  }
  throw new Error("Chrome DevTools 沒起來");
}

/* ⚠️ 不要 require('ws')（本機沒裝，第一次跑就炸）——
 *    Node 22+ 有全域 WebSocket，既有的 _cb-fc-probe / _ri-claims 都用它。 */
const sock = new WebSocket(await wsUrl());
await new Promise((r, j) => { sock.onopen = r; sock.onerror = () => j(new Error("CDP WebSocket 連線失敗")); });

let id = 0;
const pend = new Map();
sock.onmessage = (e) => {
  const m = JSON.parse(e.data.toString());
  if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
};
const cmd = (method, params = {}, sessionId) =>
  new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej });
    sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

const { targetId } = await cmd("Target.createTarget", { url: "about:blank" });
const { sessionId } = await cmd("Target.attachToTarget", { targetId, flatten: true });
const S = (m, p) => cmd(m, p, sessionId);

/* 🔴 G-11/debug 前先 Log.enable + Runtime.enable（headless-chrome-automation 紅線）*/
await S("Runtime.enable"); await S("Log.enable"); await S("Page.enable");
await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await S("Page.navigate", { url: URL_ });
await sleep(4500);

/* 捲到底再回頂，觸發 lazy 與 cookie banner（capline-trim 先例）*/
const ev = async (expr) => {
  const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
};
await ev(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=800){scrollTo(0,y);await new Promise(r=>setTimeout(r,90));}scrollTo(0,0);await new Promise(r=>setTimeout(r,600));})()`);

const out = await ev(`(() => {
  const vw = innerWidth, vh = innerHeight;
  const vis = (el) => { const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false;
    const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };

  /* ── A. 遮罩衛生（取代目視，G-7 第 3 條） ── */
  const overlays = [], topLayer = [], iframes = [];
  for (const el of document.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if ((s.position === 'fixed' || s.position === 'sticky') && r.width * r.height > vw * vh * 0.25)
      overlays.push({ t: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 50),
                      pos: s.position, area: Math.round(r.width * r.height / (vw * vh) * 100) + '%' });
    if (s.position === 'absolute' && +s.zIndex >= 1000)
      topLayer.push({ t: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 50), z: s.zIndex });
    if (el.tagName === 'IFRAME') iframes.push({ src: (el.src || '').slice(0, 70) });
  }
  const dialogs = [...document.querySelectorAll('dialog[open]')].length;
  let popovers = 0; try { popovers = [...document.querySelectorAll(':popover-open')].length; } catch {}
  const bodyOverflow = getComputedStyle(document.body).overflow;

  /* ── B. 按鈕樣本追根因（G-7：真元件有沒有進候選） ── */
  const btnSel = 'button, a[role="button"], [role="button"], input[type="submit"], input[type="button"], [class*="btn"], [class*="Btn"], [class*="button"], [class*="cta"]';
  const btnAll = [...document.querySelectorAll(btnSel)];
  const btns = btnAll.filter(vis).map((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    return { t: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 44),
             txt: (el.innerText || '').trim().slice(0, 24),
             bg: s.backgroundColor, bd: s.borderWidth + ' ' + s.borderStyle, w: Math.round(r.width), h: Math.round(r.height) }; });
  /* 🔴 Web Components（G-7 的 ibm 事故）：有沒有帶連字號的自訂標籤 */
  const custom = [...new Set([...document.querySelectorAll('*')].map(e => e.tagName.toLowerCase())
    .filter(t => t.includes('-')))].slice(0, 20);
  const shadowHosts = [...document.querySelectorAll('*')].filter(e => e.shadowRoot).length;

  /* ── C. 卡片樣本追根因（KNOWN-ISSUES 2026-10-06：候選 vs 塗裝濾網） ── */
  /* 用「≥3 個同 class 兄弟 + 尺寸」當候選，再分別套塗裝濾網 */
  const byKey = new Map();
  for (const el of document.querySelectorAll('div, article, li, section, a')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 120 || r.height < 60) continue;
    const key = el.tagName.toLowerCase() + '.' + (el.className || '').toString().trim().split(/\\s+/).slice(0,2).join('.');
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(el);
  }
  const cardCand = [];
  for (const [key, arr] of byKey) {
    if (arr.length < 3) continue;
    const el = arr[0]; const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    const painted = (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent')
      || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none';
    const hasImg = !!el.querySelector('img, picture, video, svg');
    const hasBgImg = s.backgroundImage !== 'none';
    const clipped = s.overflow === 'hidden' || s.overflow === 'clip';
    cardCand.push({ key: key.slice(0, 46), n: arr.length, w: Math.round(r.width), h: Math.round(r.height),
                    bg: s.backgroundColor, bd: s.borderTopWidth, shadow: s.boxShadow === 'none' ? 'none' : 'yes',
                    painted, hasImg, hasBgImg, clipped });
  }
  cardCand.sort((a, b) => b.n - a.n);

  /* ── D. 本維度的核心：containment 在線上真的生效嗎 ── */
  const cvEls = [];
  for (const el of document.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    if (s.contentVisibility && s.contentVisibility !== 'visible' || s.contain !== 'none'
        || (s.containIntrinsicSize && s.containIntrinsicSize !== 'none')) {
      const r = el.getBoundingClientRect();
      cvEls.push({ t: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 40),
                   cv: s.contentVisibility, contain: s.contain, cis: s.containIntrinsicSize,
                   h: Math.round(r.height) });
    }
  }
  return { url: location.href, title: document.title, vw, vh,
           docH: document.documentElement.scrollHeight,
           hygiene: { overlays, topLayer, iframes, dialogs, popovers, bodyOverflow },
           buttons: { selectorMatched: btnAll.length, visible: btns.length, list: btns },
           webComponents: { customTags: custom, shadowHosts },
           cardCandidates: cardCand,
           containment: cvEls.slice(0, 40), containmentTotal: cvEls.length };
})()`);

console.log(JSON.stringify(out, null, 1));

/* 🔴 斷言：探測器自己要先證明它量得到東西（G-71 量測沒跑會偽裝成判準不成立）*/
console.log("\n──── 斷言 ────");
const A = [];
A.push(["頁面真的載入（不是錯誤頁）", out.docH > 2000 && /wizardry/i.test(out.title)]);
A.push(["🔴 containment 線上真的生效（不只在 CSS 裡）", out.containmentTotal >= 5]);
A.push(["尺沒壞：按鈕選擇器至少匹配到東西", out.buttons.selectorMatched > 0]);
A.push(["無大面積遮罩", out.hygiene.overlays.length === 0]);
A.push(["無 top-layer 浮層", out.hygiene.topLayer.length === 0 && out.hygiene.dialogs === 0 && out.hygiene.popovers === 0]);
A.push(["無可見 iframe", out.hygiene.iframes.length === 0]);
A.push(["body 沒有被鎖捲動", out.hygiene.bodyOverflow === "visible"]);
A.push(["🔴 非 Web Components 站（G-7 ibm 事故的判準）", out.webComponents.shadowHosts === 0]);
let pass = 0;
for (const [k, v] of A) { console.log(`  ${v ? "✅" : "🔴"} ${k}`); if (v) pass++; }
console.log(`\n  ${pass}/${A.length}`);

sock.close(); reap();
