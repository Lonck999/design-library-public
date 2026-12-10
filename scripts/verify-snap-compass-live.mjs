#!/usr/bin/env node
/* 2026-10-05 🔴 驗證 snap-compass 這份 bundle 自己的控件真的算繪出來
 *
 * 為什麼不能只看原站的實測：那證明「原站的 CSS 有效」，
 * **不證明我抄進 bundle 的那份有效**。
 * 真實風險：position-area 的值寫錯、--sc-icon-* 沒被 content 吃到、
 * @import 路徑斷掉 —— 這些都不會報錯，只會讓控件安靜地不出現。
 *
 * 🔴 兩個方向都量（起點／終點），理由同 _uc-end：
 *    只量一側的話「永遠 disabled」也會通過。
 */
import { spawn } from "node:child_process";
import path from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9344;
const PROFILE = `/tmp/sc-verify-${Date.now()}`;
const page = "file://" + path.resolve("bundles/snap-compass/examples/home.html");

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
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); return (await r.json()).webSocketDebuggerUrl; }
    catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  throw new Error("Chrome 沒起來");
}
const ws = new WebSocket(await wsUrl());
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id;
  const to = setTimeout(() => { if (pending.has(i)) { pending.delete(i); rej(new Error(`${method} 逾時`)); } }, 30000);
  pending.set(i, (m) => { clearTimeout(to); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); });
  ws.send(JSON.stringify({ id: i, method, params, sessionId }));
});
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Log.enable", {}, sessionId);
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);

/* 收 console 錯誤：@import 斷掉之類的問題會在這裡現形 */
const logs = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.method === "Log.entryAdded") logs.push(m.params.entry);
});

const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description || ""));
  return r.result.value;
};

await send("Page.navigate", { url: page }, sessionId);
await new Promise((r) => setTimeout(r, 3000));

let pass = 0, fail = 0;
const ok = (c, m, extra = "") => { if (c) { console.log("  ✓ " + m); pass++; } else { console.log("  ✗ " + m + (extra ? "  → " + extra : "")); fail++; } };

/* ---- 1. token 真的載進來了（@import 沒斷） ---- */
console.log("\n① token 是否載入（@import 鏈）");
const tok = await evalJs(`(() => {
  const cs = getComputedStyle(document.documentElement);
  const names = ['--sc-ctrl-size','--sc-dot-size','--sc-accent','--sc-surface-0',
                 '--sc-icon-next','--sc-radius-round','--sc-measure'];
  const out = {};
  for (const n of names) out[n] = cs.getPropertyValue(n).trim();
  out.bodyBg = getComputedStyle(document.body).backgroundColor;
  out.bodyFont = getComputedStyle(document.body).fontFamily.slice(0,30);
  return out;
})()`);
for (const [k, v] of Object.entries(tok)) {
  if (k.startsWith("--")) ok(v !== "", `${k} = ${v || "(空)"}`);
}
ok(tok["--sc-ctrl-size"] === "44px", `控件尺寸 44px（實際 ${tok["--sc-ctrl-size"]}）`);
ok(tok["--sc-dot-size"] === "14px", `圓點尺寸 14px（實際 ${tok["--sc-dot-size"]}）`);
console.log(`    body 底色 ${tok.bodyBg}  字體 ${tok.bodyFont}…`);

/* ---- 2. 🔴 我的 bundle 的偽元素真的算繪出來 ---- */
console.log("\n② 🔴 ::scroll-button / ::scroll-marker 真的算繪（這才是重點）");
const ps = await evalJs(`(() => {
  const reel = document.querySelector('.sc-reel');
  if (!reel) return { err: '找不到 .sc-reel' };
  const out = { buttons: {}, markers: 0, markerSample: [] };
  for (const p of ['::scroll-button(left)','::scroll-button(right)']) {
    const cs = getComputedStyle(reel, p);
    out.buttons[p] = { content: cs.content, w: cs.width, h: cs.height,
                       radius: cs.borderRadius, cursor: cs.cursor,
                       opacity: (+cs.opacity).toFixed(2) };
  }
  const mg = getComputedStyle(reel, '::scroll-marker-group');
  out.markerGroup = { content: mg.content, block: mg.blockSize, pos: mg.position };
  for (const s of document.querySelectorAll('.sc-slide')) {
    const cs = getComputedStyle(s, '::scroll-marker');
    if (cs.content && cs.content !== 'none') {
      out.markers++;
      out.markerSample.push({ content: cs.content.slice(0,40), w: cs.width,
                              bg: cs.backgroundColor });
    }
  }
  out.domButtons = reel.querySelectorAll('button').length;
  out.slides = document.querySelectorAll('.sc-slide').length;
  out.scrollable = reel.scrollWidth > reel.clientWidth + 20;
  out.sw = reel.scrollWidth; out.cw = reel.clientWidth;
  return out;
})()`);
if (ps.err) { ok(false, ps.err); } else {
  ok(ps.scrollable, `容器真的溢出（scrollWidth ${ps.sw} > clientWidth ${ps.cw}）`);
  for (const [p, v] of Object.entries(ps.buttons)) {
    ok(v.content && v.content !== "none", `${p} 算繪出來 content=${v.content}`);
    ok(v.w === "44px" && v.h === "44px", `${p} 尺寸 44x44（實際 ${v.w}x${v.h}）`);
  }
  ok(ps.markers === ps.slides, `每一張都有圓點（${ps.markers}/${ps.slides}）`);
  if (ps.markerSample[0]) console.log(`    圓點樣本 content=${ps.markerSample[0].content} w=${ps.markerSample[0].w}`);
  ok(ps.markerGroup.block === "44px", `圓點帶高度 44px 觸控區（實際 ${ps.markerGroup.block}）`);
  ok(ps.domButtons === 0, `🔴 DOM 裡沒有任何輪播按鈕（實際 ${ps.domButtons} 個）`);
}

/* ---- 3. 🔴 disabled 兩個方向都要對調 ---- */
console.log("\n③ 🔴 :disabled 由 UA 算 —— 起點與終點都量");
const dis = await evalJs(`(async () => {
  const el = document.querySelector('.sc-reel');
  const read = () => {
    const o = { scrollLeft: Math.round(el.scrollLeft),
                max: Math.round(el.scrollWidth - el.clientWidth) };
    for (const p of ['::scroll-button(left)','::scroll-button(right)']) {
      const cs = getComputedStyle(el, p);
      o[p] = { cursor: cs.cursor, opacity: (+cs.opacity).toFixed(2) };
    }
    return o;
  };
  el.scrollTo({ left: 0, behavior: 'instant' });
  await new Promise(r => setTimeout(r, 800));
  const start = read();
  let guard = 0;
  while (guard++ < 40) {
    const before = el.scrollLeft;
    el.scrollBy({ left: el.clientWidth, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 350));
    if (Math.abs(el.scrollLeft - before) < 2) break;
  }
  await new Promise(r => setTimeout(r, 800));
  return { start, end: read() };
})()`);
const L = (s, p) => s[p].cursor === "not-allowed";
console.log(`    起點 scrollLeft=${dis.start.scrollLeft}/${dis.start.max}`);
console.log(`      left  ${dis.start['::scroll-button(left)'].cursor} op=${dis.start['::scroll-button(left)'].opacity}`);
console.log(`      right ${dis.start['::scroll-button(right)'].cursor} op=${dis.start['::scroll-button(right)'].opacity}`);
console.log(`    終點 scrollLeft=${dis.end.scrollLeft}/${dis.end.max}`);
console.log(`      left  ${dis.end['::scroll-button(left)'].cursor} op=${dis.end['::scroll-button(left)'].opacity}`);
console.log(`      right ${dis.end['::scroll-button(right)'].cursor} op=${dis.end['::scroll-button(right)'].opacity}`);
ok(L(dis.start, "::scroll-button(left)"), "起點：left 是 disabled");
ok(!L(dis.start, "::scroll-button(right)"), "起點：right 可按");
ok(!L(dis.end, "::scroll-button(left)"), "終點：left 可按");
ok(L(dis.end, "::scroll-button(right)"), "終點：right 是 disabled");

/* ---- 4. 🔴 scroll-state(snapped)：caption 真的隨 snap 升降 ---- */
console.log("\n④ 🔴 每一張自己知道有沒有被 snap 住（本份的主張）");
const snap = await evalJs(`(async () => {
  const el = document.querySelector('.sc-reel');
  const slides = [...document.querySelectorAll('.sc-slide')];
  const caps = () => slides.map(s => {
    const c = s.querySelector('figcaption');
    const t = getComputedStyle(c).transform;
    return t === 'none' ? 0 : Math.round(Math.abs(+(t.match(/matrix.*,\\s*([-\\d.]+)\\)/)||[0,0])[1]));
  });
  el.scrollTo({ left: 0, behavior: 'instant' });
  await new Promise(r => setTimeout(r, 900));
  const atFirst = caps();
  /* 捲到第三張附近 */
  el.scrollBy({ left: el.clientWidth * 2, behavior: 'instant' });
  await new Promise(r => setTimeout(r, 900));
  const atThird = caps();
  return { atFirst, atThird, n: slides.length,
           supported: CSS.supports('container-type','scroll-state') };
})()`);
console.log(`    支援 container-type: scroll-state = ${snap.supported}`);
console.log(`    停在第 1 張時各 caption 的位移：[${snap.atFirst.join(', ')}]`);
console.log(`    捲到第 3 張時各 caption 的位移：[${snap.atThird.join(', ')}]`);
ok(snap.supported, "瀏覽器支援 scroll-state");
const changed = snap.atFirst.some((v, i) => v !== snap.atThird[i]);
ok(changed, "🔴 caption 的位移隨 snap 狀態改變（不是全部一樣）");
const firstUp = snap.atFirst[0] === 0;
ok(firstUp, `停在第 1 張時它的 caption 是升起的（位移 ${snap.atFirst[0]}）`);
const firstDownLater = snap.atThird[0] > 0;
ok(firstDownLater, `捲走之後第 1 張的 caption 收下去（位移 ${snap.atThird[0]}）`);

/* ---- 5. 降級導覽在支援的情況下應該隱藏 ---- */
console.log("\n⑤ 降級路徑");
const deg = await evalJs(`(() => {
  const nav = document.querySelector('.sc-fallback-nav');
  return { display: getComputedStyle(nav).display,
           links: nav.querySelectorAll('a').length,
           supportsMarker: CSS.supports('selector(::scroll-marker)') };
})()`);
ok(deg.supportsMarker && deg.display === "none",
   `支援 ::scroll-marker 時降級導覽隱藏（display=${deg.display}）`);
ok(deg.links === 5, `降級導覽的連結在 DOM 裡（${deg.links} 個，不支援時才顯示）`);

/* ---- 6. console 沒有錯誤 ---- */
console.log("\n⑥ console");
const errs = logs.filter((l) => l.level === "error");
ok(errs.length === 0, `沒有 console error（${errs.length} 條）`,
   errs.map((e) => e.text).join(" | "));

console.log(`\n${fail === 0 ? "✅" : "🔴"} ${pass} 通過 / ${fail} 失敗`);
ws.close();
process.exit(fail === 0 ? 0 : 1);
