#!/usr/bin/env node
/* 2026-10-05 chrome.dev/carousel 現場量測
 *
 * 要回答三件事（都不能靠讀 CSS 推論）：
 *   A. 🔴 unsupported banner 在本機 Chrome 154 是不是真的隱藏了
 *      （站方自己說要 Chrome 135+；若 banner 可見，整份資料是降級畫面）
 *   B. ::scroll-button() / ::scroll-marker 偽元素是不是真的算繪出來
 *      （G-121/G-27：CSS 裡有 ≠ 線上真的渲染；偽元素沒有 DOM 節點，
 *        只能用 getComputedStyle(el, pseudo).content !== 'none' 判斷）
 *   C. 🔴 ::scroll-button(*):disabled 是不是真的由 UA 算
 *      （捲到最左時 left 鍵應該 disabled、捲到最右時 right 鍵 disabled
 *        —— 這是本分類「disabled 由 UA 算而非作者加 class」的核心主張，
 *        要兩個方向都量，只量一邊的話「永遠 disabled」也會過）
 *
 * 用法：node scripts/_uc-live-2026-10-05.mjs <url>
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9341;
const PROFILE = `/tmp/uc-live-${Date.now()}`;
const url = process.argv[2] || "https://api.example.com/carousel/horizontal/cards/";

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });

/* 🔴 exit handler 必備，否則逾時留下永生瀏覽器且完全靜默 */
const kill = () => { try { chrome.kill("SIGKILL"); } catch {} };
process.on("exit", kill);
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); return (await r.json()).webSocketDebuggerUrl; }
    catch { await new Promise((r) => setTimeout(r, 250)); }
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
/* 🔴 每個 CDP 呼叫都要有逾時，否則整支腳本會無聲掛住
   （2026-10-05 實測：沒有逾時的版本吃掉 180 秒而且什麼都沒印） */
const send = (method, params = {}, sessionId) =>
  new Promise((res, rej) => {
    const i = ++id;
    const to = setTimeout(() => {
      if (pending.has(i)) { pending.delete(i); rej(new Error(`${method} 逾時 30s`)); }
    }, 30000);
    pending.set(i, (m) => {
      clearTimeout(to);
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
    });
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

await send("Page.navigate", { url }, sessionId);
await new Promise((r) => setTimeout(r, 4000));

const res = await evalJs(`(() => {
  const R = { url: location.href, title: document.title };
  const vis = (el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden'
        && parseFloat(cs.opacity) > 0.01 && r.width > 1 && r.height > 1;
  };

  /* ---- A. unsupported banner 可見嗎 ---- */
  const b = document.querySelector('.support-banner');
  R.banner = b ? { present: true, visible: vis(b),
                   display: getComputedStyle(b).display,
                   rect: (({width,height}) => ({w:Math.round(width),h:Math.round(height)}))(b.getBoundingClientRect()) }
                : { present: false };

  /* ---- B. 偽元素真的算繪了嗎 ---- */
  const PSEUDO = ['::scroll-button(right)','::scroll-button(left)',
                  '::scroll-button(up)','::scroll-button(down)',
                  '::scroll-marker','::scroll-marker-group'];
  R.pseudo = [];
  for (const el of document.querySelectorAll('*')) {
    for (const p of PSEUDO) {
      let cs; try { cs = getComputedStyle(el, p); } catch { continue; }
      const c = cs.content;
      if (c && c !== 'none' && c !== 'normal') {
        R.pseudo.push({ pseudo: p, tag: el.tagName.toLowerCase(),
          cls: (el.className||'').toString().slice(0,40),
          content: c.slice(0,30),
          bg: cs.backgroundColor, color: cs.color,
          w: cs.width, h: cs.height, radius: cs.borderRadius,
          inset: cs.insetBlockEnd + ' / ' + cs.insetInlineStart });
      }
    }
  }

  /* ---- 找出捲動容器（有 scroll-marker-group 或可水平捲的） ---- */
  const scrollers = [...document.querySelectorAll('*')].filter(el => {
    const cs = getComputedStyle(el);
    return el.scrollWidth > el.clientWidth + 20
        && ['auto','scroll'].includes(cs.overflowX);
  }).map(el => ({ el, cls: (el.className||'').toString().slice(0,40),
                  tag: el.tagName.toLowerCase(),
                  sw: el.scrollWidth, cw: el.clientWidth,
                  mg: getComputedStyle(el).scrollMarkerGroup,
                  snapType: getComputedStyle(el).scrollSnapType }));
  R.scrollers = scrollers.map(({el, ...rest}) => rest);
  window.__sc = scrollers.length ? scrollers[0].el : null;

  /* ---- C. 捲到最左時各鍵的 UA 狀態 ---- */
  if (window.__sc) {
    window.__sc.scrollLeft = 0;
    R.atStart = { scrollLeft: window.__sc.scrollLeft };
  }
  return R;
})()`);

console.log("=".repeat(74));
console.log(res.url, "|", res.title);
console.log("\n--- A. unsupported banner（站方要求 Chrome 135+）");
console.log("   ", JSON.stringify(res.banner));
console.log(res.banner.visible
  ? "    🔴 banner 可見 ⇒ 這是降級畫面，資料不可用"
  : "    ✅ banner 隱藏 ⇒ 本機瀏覽器支援這些特性，拿到的是完整畫面");

console.log("\n--- B. 真的算繪出來的 UA 偽元素（CSS 裡有 ≠ 線上有）");
if (!res.pseudo.length) console.log("    🔴 一個都沒有算繪出來");
for (const p of res.pseudo) {
  console.log(`    ${p.pseudo.padEnd(26)} on ${p.tag}.${p.cls}`);
  console.log(`      content=${p.content}  size=${p.w}x${p.h}  bg=${p.bg}  radius=${p.radius}`);
}

console.log("\n--- 捲動容器");
for (const s of res.scrollers) {
  console.log(`    ${s.tag}.${s.cls}  scrollWidth=${s.sw} clientWidth=${s.cw}`);
  console.log(`      scroll-marker-group=${s.mg}  scroll-snap-type=${s.snapType}`);
}

/* ---- C. 兩個方向各量一次 disabled（只量一邊的話「永遠 disabled」也會過） ---- */
console.log("\n--- C. 🔴 ::scroll-button(*):disabled 是不是由 UA 依溢出算");
if (!res.scrollers.length) {
  console.log("    ⚠ 找不到水平捲動容器，這項量不到");
} else {
  for (const [label, pos] of [["捲到最左 (scrollLeft=0)", "start"], ["捲到最右 (scrollLeft=max)", "end"]]) {
    const r = await evalJs(`(async () => {
      const el = window.__sc;
      el.scrollLeft = ${pos === "start" ? "0" : "el.scrollWidth"};
      await new Promise(r => setTimeout(r, 700));
      const out = { scrollLeft: Math.round(el.scrollLeft),
                    max: Math.round(el.scrollWidth - el.clientWidth) };
      for (const p of ['::scroll-button(left)','::scroll-button(right)']) {
        const cs = getComputedStyle(el, p);
        out[p] = { opacity: cs.opacity, cursor: cs.cursor,
                   bg: cs.backgroundColor, color: cs.color };
      }
      return out;
    })()`);
    console.log(`    ${label}  scrollLeft=${r.scrollLeft}/${r.max}`);
    for (const p of ['::scroll-button(left)', '::scroll-button(right)']) {
      console.log(`      ${p.padEnd(24)} opacity=${r[p].opacity} cursor=${r[p].cursor} bg=${r[p].bg}`);
    }
  }
  console.log("    判讀：兩個方向的 opacity/cursor 若互相對調 ⇒ disabled 真的由 UA 算，");
  console.log("          作者沒有寫任何 JS 去加 class（本分類的核心主張）。");
}

ws.close();
process.exit(0);   /* 🔴 明確退出：ws/chrome 的 handle 會讓 node 不自己結束 */
