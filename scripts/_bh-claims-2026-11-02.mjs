#!/usr/bin/env node
/* 2026-11-02 bulkhead 主張驗證 —— 量 computed ＋ 幾何 ＋ 像素 ＋ hit-test，不是 regex
 *
 * 用法：node scripts/_bh-claims-2026-11-02.mjs [--bundle bulkhead]
 * 退出碼：0 全部成立；1 有主張不成立；2 腳本自己壞了
 * 負向控制：bash scripts/_bh-negctl-2026-11-02.sh（植入後必須轉紅且掉在預期那一條）
 */
import { spawn } from "node:child_process";
import { inflateSync } from "node:zlib";
import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const argv = process.argv.slice(2);
const bi = argv.indexOf("--bundle");
const SLUG = bi >= 0 ? argv[bi + 1] : "bulkhead";
const BUNDLE = join(ROOT, "bundles", SLUG);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png" };

const srv = await new Promise((ok) => { const s = createServer((req, res) => {
  const p = join(BUNDLE, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(BUNDLE) || !existsSync(p)) { res.writeHead(404); return res.end("404"); }
  res.writeHead(200, { "content-type": MIME[extname(p)] || "application/octet-stream" }); res.end(readFileSync(p));
}); s.listen(0, "127.0.0.1", () => ok(s)); });
const base = `http://127.0.0.1:${srv.address().port}`;

const port = 9600 + (process.pid % 300);
const profile = mkdtempSync(join(tmpdir(), "_tmp-bh-claims-"));
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--headless=new", "--no-first-run", "--disable-extensions", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
let killed = false;
const reap = () => { if (!killed) { killed = true; try { chrome.kill("SIGKILL"); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} } };
process.on("exit", reap);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { reap(); process.exit(1); });
process.on("uncaughtException", (e) => { console.error("🔴 uncaught:", e?.stack || e); reap(); process.exit(2); });
process.on("unhandledRejection", (e) => { console.error("🔴 unhandled:", e?.stack || e); reap(); process.exit(2); });

let ws; for (let i = 0; i < 80 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl; } catch { await sleep(250); } }
const sock = new WebSocket(ws); await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
let id = 0; const pend = new Map();
sock.onmessage = (e) => { const m = JSON.parse(e.data.toString()); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
const cmd = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const { targetId } = await cmd("Target.createTarget", { url: "about:blank" });
const { sessionId } = await cmd("Target.attachToTarget", { targetId, flatten: true });
const S = (m, p) => cmd(m, p, sessionId);
await S("Runtime.enable"); await S("Page.enable"); await S("DOM.enable"); await S("CSS.enable");
const ev = async (expr) => { const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };
const view = (w, h = 900) => S("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
async function open(page, w = 1440) { await view(w); await S("Page.navigate", { url: `${base}/examples/${page}` }); await sleep(900); await ev("document.fonts.ready.then(()=>1)"); }
/* 🔴 headless 會跟著 macOS 外觀（03:00 自動切深色）⇒ 不鎖定的話「淺色」主張量到的是深色。第一版 ⑫ 就這樣假紅 */
await S("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });

function png1(b64) {
  const buf = Buffer.from(b64, "base64"); let o = 8, idat = [], ct;
  while (o < buf.length) { const len = buf.readUInt32BE(o); const t = buf.toString("ascii", o + 4, o + 8); const d = buf.subarray(o + 8, o + 8 + len);
    if (t === "IHDR") ct = d[9]; if (t === "IDAT") idat.push(d); o += 12 + len; }
  const ch = { 2: 3, 6: 4 }[ct]; const raw = inflateSync(Buffer.concat(idat)); const p = raw.subarray(1, 1 + ch);
  return [p[0], p[1], p[2]];
}
async function pixel(x, y) { const r = await S("Page.captureScreenshot", { format: "png", clip: { x, y, width: 1, height: 1, scale: 1 } }); return png1(r.data); }
async function forceOn(selector, states) {
  const { root } = await S("DOM.getDocument", { depth: -1 });
  const { nodeId } = await S("DOM.querySelector", { nodeId: root.nodeId, selector });
  if (!nodeId) throw new Error("找不到 " + selector);
  await S("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: states });
}

const A = [];
const claim = (n, label, ok, detail) => { A.push({ n, label, ok: !!ok, detail }); };

/* ── home @1440 ── */
await open("home.html");
const H = await ev(`(() => {
  const cs = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e) : null; };
  const rooms = ['.bh-page > header','.bh-page > main','.bh-page > main > article','.bh-older-newer','.bh-sidebar__inner'];
  const r = {};
  r.code = cs('.bh-code')?.contain;
  r.rooms = rooms.map(s => [s, cs(s)?.contain]);
  r.share = cs('.bh-share')?.contain;
  r.strip = cs('.bh-strip')?.contain;
  const arts = [...document.querySelectorAll('.bh-page > main > article')];
  r.defer = arts.map(a => [getComputedStyle(a).contentVisibility, getComputedStyle(a).containIntrinsicSize]);
  const fn = cs('.bh-footnotes'); r.footDefer = [fn.contentVisibility, fn.containIntrinsicSize];
  r.clipMargin = cs('.bh-page > main > article').overflowClipMargin;
  r.rootFs = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const st = document.querySelector('.bh-strip'), art = arts[0];
  r.stripW = st.getBoundingClientRect().width; r.artW = art.getBoundingClientRect().width;
  r.stripScrollW = st.scrollWidth; r.stripClientW = st.clientWidth;
  r.docScrollW = document.documentElement.scrollWidth; r.vw = innerWidth;
  r.fonts = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g,''));
  r.bg = getComputedStyle(document.querySelector('.bh-page')).backgroundColor;
  return r;
})()`);

claim(1, "room 艙五種全是 contain: content", H.rooms.every(([, c]) => c === "content"), H.rooms);
claim(2, "widget 艙＝layout style（不含 paint）", H.share === "layout style", H.share);
claim(3, "strip 艙＝inline-size layout paint", H.strip === "inline-size layout paint", H.strip);
claim(4, "deferred：第 2、3 篇 auto＋auto 10px auto 500px；第 1 篇 visible；腳註 auto",
  H.defer[0][0] === "visible" && H.defer.slice(1).every(([cv, cis]) => cv === "auto" && cis === "auto 10px auto 500px")
  && H.footDefer[0] === "auto", { defer: H.defer, foot: H.footDefer });
claim(5, "clip margin = .375rem（≥ 焦點環外緣 5.8px；字面長度才生效）", Math.abs(parseFloat(H.clipMargin) - 0.375 * H.rootFs) < 0.05, H.clipMargin);
claim(16, "code＝room＋inline-size（strict 以外的四種全開）", [...(H.code || "").split(" ")].sort().join(" ") === "inline-size layout paint style", H.code);   /* computed 序列化順序≠宣告順序，比集合 */
claim(6, "strip 不寬於文章、內容比它寬且可捲", Math.abs(H.stripW - H.artW) < 1 && H.stripScrollW > H.stripClientW + 100, { stripW: H.stripW, artW: H.artW, scrollW: H.stripScrollW });
claim(7, "整頁不出現橫向捲動（寬影格沒撐開）", H.docScrollW <= H.vw, { docScrollW: H.docScrollW, vw: H.vw });
claim(8, "兩支內嵌字型真的載入", H.fonts.includes("rubik") && H.fonts.includes("playfair-caps"), H.fonts);

/* 9：焦點環在艙邊不被裁 —— 讀艙左緣外 3px 的像素，對照外 40px 的頁面底色 */
const ring = await ev(`(() => {
  const art = document.querySelector('.bh-page > main > article');
  const p = document.createElement('p'); p.innerHTML = '<a id="_edge" href="#">Edge link</a> sits flush.'; art.appendChild(p);
  const lr = document.getElementById('_edge').getBoundingClientRect();
  scrollTo(0, lr.top + scrollY - 300);
  const ar2 = art.getBoundingClientRect(), lr2 = document.getElementById('_edge').getBoundingClientRect();
  /* 🔴 Page.captureScreenshot 的 clip 是**文件座標**不是視窗座標 —— 捲動後要加 scrollY。
     第一版用視窗 y 取樣，量到的是 300px 上方的白底，帶 contain／不帶 contain 都是 255 ⇒ 假紅 */
  return { artL: ar2.left, linkL: lr2.left, y: lr2.top + lr2.height / 2 + scrollY };
})()`);
await forceOn("#_edge", ["focus", "focus-visible"]);
await sleep(300);
const bgPx = await pixel(Math.round(ring.artL) - 40, Math.round(ring.y));
const ringPx = await pixel(Math.round(ring.artL) - 3, Math.round(ring.y));
const insidePx = await pixel(Math.round(ring.artL) + 2, Math.round(ring.y));   /* 取樣器自證：連結內必是 quote-bg */
claim(9, "🔴 焦點環越過艙左緣 3px 仍畫得出（不是頁面底色）",
  Math.abs(ring.linkL - ring.artL) < 1 && insidePx.some((v, i) => Math.abs(v - bgPx[i]) > 8)
  && ringPx.some((v, i) => Math.abs(v - bgPx[i]) > 8), { ...ring, bgPx, ringPx, insidePx });

/* 10：widget 艙 hover 1.7× 畫得出宿主外，且超出處點得到 */
await ev(`scrollTo(0,0)`);
await forceOn(".bh-share > button", ["hover"]);
await sleep(500);
const W = await ev(`(() => { const h = document.querySelector('.bh-share'), b = h.querySelector('button');
  const hr = h.getBoundingClientRect(), br = b.getBoundingClientRect();
  const y = br.top + br.height/2; const x = br.left + 2;
  const hit = document.elementFromPoint(x, y);
  return { hostL: hr.left, btnL: br.left, overhang: hr.left - br.left, hitIsBtn: !!(hit && b.contains(hit)), tf: getComputedStyle(b).transform }; })()`);
claim(10, "🔴 widget：放大的按鈕超出宿主 ≥3px 且超出處仍點得到", W.overhang >= 3 && W.hitIsBtn, W);

/* 11：fixed 被艙接走；popover 不受影響 */
const F = await ev(`(() => { const art = document.querySelector('.bh-page > main > article');
  const f = document.createElement('div'); f.style.cssText='position:fixed;top:0;left:0;width:4px;height:4px'; art.appendChild(f);
  const p = document.createElement('div'); p.className='bh-pop'; p.popover='manual'; p.style.cssText='top:0;left:0;width:4px;height:4px;padding:0;border:0'; art.appendChild(p); p.showPopover();
  const ar = art.getBoundingClientRect(), fr = f.getBoundingClientRect(), pr = p.getBoundingClientRect();
  const o = { artTop: Math.round(ar.top), artLeft: Math.round(ar.left), fixed: [Math.round(fr.top), Math.round(fr.left)], pop: [Math.round(pr.top), Math.round(pr.left)] };
  p.hidePopover(); p.remove(); f.remove(); return o; })()`);
claim(11, "艙接走 fixed（貼艙左上），popover 仍貼視窗 0,0",
  F.fixed[0] === F.artTop && F.fixed[1] === F.artLeft && F.pop[0] === 0 && F.pop[1] === 0, F);

/* 12：雙主題 */
await S("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
await sleep(300);
const dk = await ev(`getComputedStyle(document.querySelector('.bh-page')).backgroundColor`);
claim(12, "雙主題：淺 #FFFFFF／深 #1B1B1B", H.bg === "rgb(255, 255, 255)" && dk === "rgb(27, 27, 27)", { light: H.bg, dark: dk });
await S("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });

/* 13：列印拆艙 */
await S("Emulation.setEmulatedMedia", { media: "print" });
await sleep(300);
const P = await ev(`(() => { const a=[...document.querySelectorAll('.bh-page > main > article')]; return { c: a.map(x=>getComputedStyle(x).contain), cv: a.map(x=>getComputedStyle(x).contentVisibility) }; })()`);
claim(13, "列印時艙全拆（contain none、cv visible）", P.c.every((c) => c === "none") && P.cv.every((c) => c === "visible"), P);
await S("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-color-scheme", value: "light" }] });

/* 14：窄寬 390 */
await open("home.html", 390);
const N = await ev(`({ docW: document.documentElement.scrollWidth, vw: innerWidth, stripW: document.querySelector('.bh-strip').getBoundingClientRect().width })`);
claim(14, "390 寬：無橫向捲動", N.docW <= N.vw, N);

/* 17：程式碼行號真的遞增（讀 AX tree 裡 ::before 的計數器文字；computed 看不到 counter 值）*/
await S("Accessibility.enable");
const ax = await S("Accessibility.getFullAXTree");
const nums = ax.nodes.map((n) => n.name?.value).filter((v) => v && /^\d+$/.test(v.trim())).map((v) => +v);
claim(17, "🔴 程式碼行號遞增（contain: style 艙裡的 counter 要在子層 reset）", nums.includes(3) && nums.includes(5), { nums: nums.slice(0, 20) });
await S("Accessibility.disable");

/* 15：ui-kit */
await open("ui-kit.html");
const K = await ev(`({ btn: document.querySelectorAll('.bh-btn').length, share: getComputedStyle(document.querySelector('.bh-share')).contain, docW: document.documentElement.scrollWidth, vw: innerWidth })`);
claim(15, "ui-kit：按鈕 3、widget 艙生效、無橫捲", K.btn === 3 && K.share === "layout style" && K.docW <= K.vw, K);

let pass = 0;
for (const a of A) { console.log(`  ${a.ok ? "✅" : "🔴"} ${String(a.n).padStart(2)} ${a.label}${a.ok ? "" : "\n       " + JSON.stringify(a.detail)}`); if (a.ok) pass++; }
console.log(`\n  ${pass}/${A.length}`);
console.log("FAILED_IDS=" + A.filter((a) => !a.ok).map((a) => a.n).join(","));
sock.close(); reap();
process.exit(pass === A.length ? 0 : 1);
