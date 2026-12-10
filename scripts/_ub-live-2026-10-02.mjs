#!/usr/bin/env node
/* 2026-10-02 utilitybend.com 現場量測
 * 🔴 G-121/G-27：CSS 裡有 ≠ 線上真的渲染。開真瀏覽器量 computed + 幾何。
 * 🔴 G-143 的教訓補強：同時回答「這站有沒有可取用的 UI 語言」——
 *    不只數技術訊號，還要看抽到的元件是不是產品 UI（不是示範方塊 / <code>）。
 *
 * 用法：node scripts/_ub-live-2026-10-02.mjs <url> [...]
 */
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9323;
const PROFILE = `/tmp/ub-live-${Date.now()}`;

const urls = process.argv.slice(2);
if (!urls.length) { console.error("需要至少一個 url"); process.exit(2); }

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });

/* 🔴 55 支 .mjs 全無 exit handler → 留下永生瀏覽器且完全靜默。本支有。 */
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

const out = [];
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
await send("Log.enable", {}, sessionId);          // 🔴 debug 前先開 log
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);

const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate",
    { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description || ""));
  return r.result.value;
};

for (const url of urls) {
  await send("Page.navigate", { url }, sessionId);
  await new Promise((r) => setTimeout(r, 3500));
  await evalJs(`new Promise(r=>{let y=0;const s=setInterval(()=>{window.scrollTo(0,y+=900);if(y>document.body.scrollHeight){clearInterval(s);window.scrollTo(0,0);r(1)}},90)})`);
  await new Promise((r) => setTimeout(r, 1200));

  const res = await evalJs(`(() => {
    const R = { url: location.href, title: document.title };

    /* ---- 1. 真的有渲染出來的 scroll-button / scroll-marker 嗎？ ----
       🔴 偽元素沒有 DOM 節點，getComputedStyle(el, '::scroll-button(right)')
          的 content 不是 'none' 才算這個偽元素存在。 */
    const PSEUDO = ['::scroll-button(right)','::scroll-button(left)',
                    '::scroll-button(inline-start)','::scroll-button(inline-end)',
                    '::scroll-marker','::scroll-marker-group'];
    const pseudoHits = [];
    const all = [...document.querySelectorAll('*')];
    for (const el of all) {
      for (const p of PSEUDO) {
        let cs; try { cs = getComputedStyle(el, p); } catch { continue; }
        const c = cs.content;
        if (c && c !== 'none' && c !== 'normal') {
          pseudoHits.push({
            pseudo: p, tag: el.tagName.toLowerCase(),
            cls: (el.className||'').toString().slice(0,60),
            content: c.slice(0,40),
            w: Math.round(el.getBoundingClientRect().width),
            h: Math.round(el.getBoundingClientRect().height),
          });
        }
      }
    }
    R.pseudoHits = pseudoHits.slice(0, 30);
    R.pseudoCount = pseudoHits.length;

    /* ---- 2. scroll-marker-group / snap 容器 computed ---- */
    const snapEls = all.filter(e => {
      const cs = getComputedStyle(e);
      return (cs.scrollSnapType && cs.scrollSnapType !== 'none')
          || (cs.scrollMarkerGroup && cs.scrollMarkerGroup !== 'none');
    }).map(e => {
      const cs = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return { tag: e.tagName.toLowerCase(), cls:(e.className||'').toString().slice(0,60),
               snapType: cs.scrollSnapType, markerGroup: cs.scrollMarkerGroup||null,
               overflowX: cs.overflowX, children: e.children.length,
               w: Math.round(r.width), h: Math.round(r.height),
               scrollW: e.scrollWidth, clientW: e.clientWidth };
    });
    R.snapContainers = snapEls.slice(0, 12);

    /* ---- 3. <details> 的 ::details-content 與 interpolate-size ---- */
    const det = [...document.querySelectorAll('details')].map(d => {
      const cs = getComputedStyle(d);
      let dc = null; try {
        const c = getComputedStyle(d, '::details-content');
        dc = { height: c.height, overflow: c.overflow, transitionProperty: c.transitionProperty,
               transitionBehavior: c.transitionBehavior||null, contentVisibility: c.contentVisibility||null };
      } catch {}
      return { open: d.open, cls:(d.className||'').toString().slice(0,50),
               interpolateSize: cs.interpolateSize || null,
               detailsContent: dc };
    });
    R.details = det.slice(0, 10);
    R.detailsCount = document.querySelectorAll('details').length;

    /* ---- 4. 錨定定位（anchor-name 真的生效？） ---- */
    const anchored = all.filter(e => {
      const cs = getComputedStyle(e);
      /* ⚠ positionAnchor 預設是 'normal'（不是 none/auto）—— 不排掉會匹配到
         每一個元素（含 <meta>），那是假陽性，第一版就踩了。 */
      return (cs.anchorName && cs.anchorName !== 'none')
          || (cs.positionAnchor && !['auto','none','normal',''].includes(cs.positionAnchor));
    }).map(e => {
      const cs = getComputedStyle(e);
      return { tag:e.tagName.toLowerCase(), cls:(e.className||'').toString().slice(0,50),
               anchorName: cs.anchorName, positionAnchor: cs.positionAnchor||null,
               positionArea: cs.positionArea||null };
    });
    R.anchored = anchored.slice(0, 12);

    /* ---- 5. 🔴 G-143：這站有沒有「可取用的 UI 語言」？ ----
       抽到的卡片／按鈕的 class 要是產品元件，不是 .note / .language-css / <code> */
    const btn = [...document.querySelectorAll('button, .button, [class*="btn"], a[class*="button"]')]
      .filter(e => { const r=e.getBoundingClientRect(); return r.width>8 && r.height>8; })
      .map(e => ({ tag:e.tagName.toLowerCase(), cls:(e.className||'').toString().slice(0,60),
                   txt:(e.textContent||'').trim().slice(0,24) }));
    R.buttonSamples = btn.slice(0, 20); R.buttonCount = btn.length;
    const codeish = all.filter(e => /^(code|pre|kbd|samp)$/i.test(e.tagName)).length;
    R.codeElementCount = codeish;
    R.elementCount = all.length;

    /* ---- 6. 版面機制（是不是只有 prose？）---- */
    const grids = all.filter(e => /grid/.test(getComputedStyle(e).display)).length;
    R.gridElements = grids;
    R.articleCount = document.querySelectorAll('article').length;
    R.navCount = document.querySelectorAll('nav').length;
    R.dialogCount = document.querySelectorAll('dialog').length;
    R.popoverCount = document.querySelectorAll('[popover]').length;
    return R;
  })()`);

  out.push(res);
  console.log("\n" + "=".repeat(74));
  console.log(res.url, "|", res.title);
  console.log(`元素 ${res.elementCount} / grid ${res.gridElements} / article ${res.articleCount} / <code> ${res.codeElementCount}`);
  console.log(`按鈕 ${res.buttonCount} / details ${res.detailsCount} / dialog ${res.dialogCount} / popover ${res.popoverCount}`);
  console.log(`🔴 渲染出來的 scroll 偽元素：${res.pseudoCount}`);
  for (const p of res.pseudoHits) console.log(`   ${p.pseudo}  ${p.tag}.${p.cls}  content=${p.content}  ${p.w}x${p.h}`);
  console.log(`snap/markerGroup 容器：${res.snapContainers.length}`);
  for (const s of res.snapContainers) console.log(`   ${s.tag}.${s.cls}  snap=${s.snapType} group=${s.markerGroup} ofx=${s.overflowX} kids=${s.children} ${s.scrollW}/${s.clientW}`);
  console.log(`details：`);
  for (const d of res.details) console.log(`   open=${d.open} .${d.cls} interpolate-size=${d.interpolateSize} dc=${JSON.stringify(d.detailsContent)}`);
  console.log(`anchored：${res.anchored.length}`);
  for (const a of res.anchored) console.log(`   ${a.tag}.${a.cls} name=${a.anchorName} anchor=${a.positionAnchor} area=${a.positionArea}`);
  console.log(`按鈕樣本：`);
  for (const b of res.buttonSamples.slice(0, 10)) console.log(`   ${b.tag}.${b.cls} "${b.txt}"`);
}

writeFileSync(new URL("./_ub-live-2026-10-02.json", import.meta.url), JSON.stringify(out, null, 2));
console.log("\n→ scripts/_ub-live-2026-10-02.json");
ws.close(); kill();
