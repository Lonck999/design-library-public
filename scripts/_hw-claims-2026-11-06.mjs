#!/usr/bin/env node
/* 2026-11-06 hairline-wrap 主張驗證 —— 量 computed ＋ 幾何 ＋ 像素，不是 regex
 *
 * 用法：node scripts/_hw-claims-2026-11-06.mjs                       # 驗 bundles/hairline-wrap
 *       BUNDLE_DIR=/tmp/x node scripts/_hw-claims-2026-11-06.mjs     # 驗副本（負向控制用）
 * 退出碼：0 全過；1 有紅；2 腳本自己壞了
 *
 * 原站基準（_hw-pixels-2026-11-06.mjs，joshwcomeau.com 390 寬，同一元素當場切 slice 截圖）：
 *   連結 box-shadow 0 1.5px 0：clone/slice 位元組相同；code 晶片：不同；植入模糊／padding：不同
 * 本份的主張是那個判準：
 *   ② 1.5px 底線 clone/slice 像素一致（不必 clone 也對）—— 而同一支取樣器對模糊陰影必須量出差異（自證）
 *   ③④ 有 padding 的晶片、擴張環 —— clone 才閉合
 *
 * 🔴 G-204 帶過來的三條：走訪器同時走 .styleSheet（@import）並自證命中 > 0；讀 rects[n] 前先擋長度；
 *    色彩一律交給瀏覽器轉 sRGB（canvas），不自己 regex（G-39：dark 主題的按鈕底是 oklch()）
 */
import { spawn } from "node:child_process";
import { inflateSync } from "node:zlib";
import { readFileSync, existsSync, mkdtempSync, rmSync, statSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const BUNDLE = process.env.BUNDLE_DIR || join(ROOT, "bundles", "hairline-wrap");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png" };

const srv = await new Promise((ok) => { const s = createServer((req, res) => {
  const p = join(BUNDLE, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(BUNDLE) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end("404"); }
  res.writeHead(200, { "content-type": MIME[extname(p)] || "application/octet-stream" }); res.end(readFileSync(p));
}); s.listen(0, "127.0.0.1", () => ok(s)); });
const base = `http://127.0.0.1:${srv.address().port}`;

const port = 9600 + (process.pid % 300);
const profile = mkdtempSync(join(tmpdir(), "_tmp-hw-claims-"));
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
await S("Runtime.enable"); await S("Page.enable");
const ev = async (expr) => { const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };
let scheme = "light";
const media = (features = [], type = "") => S("Emulation.setEmulatedMedia", { media: type, features: [{ name: "prefers-color-scheme", value: scheme }, ...features] });
async function open(w = 1440, sch = "light") {
  scheme = sch;
  /* 🔴 bulkhead ⑤：headless 會跟 macOS 外觀切深色 ⇒ 每次開頁都明寫 prefers-color-scheme */
  await S("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
  await media();
  await S("Page.navigate", { url: `${base}/examples/ui-kit.html` }); await sleep(900);
  await ev("document.fonts.ready.then(()=>1)");
}

/* ---- PNG 解碼（五種 filter）---- */
function decodePng(b64) {
  const buf = Buffer.from(b64, "base64"); let o = 8, idat = [], w, h, ct;
  while (o < buf.length) { const len = buf.readUInt32BE(o); const t = buf.toString("ascii", o + 4, o + 8); const d = buf.subarray(o + 8, o + 8 + len);
    if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (t === "IDAT") idat.push(d); o += 12 + len; }
  const ch = { 2: 3, 6: 4 }[ct]; const raw = inflateSync(Buffer.concat(idat)); const stride = w * ch;
  const out = Buffer.alloc(h * stride); let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)); const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch] : 0, b = prev[x], c = x >= ch ? prev[x - ch] : 0;
      let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
      cur[x] = v & 255;
    }
    prev = cur;
  }
  return { w, h, raw: out, px: (x, y) => { const i = y * stride + x * ch; return [out[i], out[i + 1], out[i + 2]]; } };
}
async function shotRaw(x, y, width, height) {
  const sy = await ev("scrollY"); const sx = await ev("scrollX");
  /* 🔴 bulkhead ⑤：clip 是文件座標 */
  const r = await S("Page.captureScreenshot", { format: "png", clip: { x: x + sx, y: y + sy, width, height, scale: 1 } });
  return r.data;
}
const shot = async (...a) => decodePng(await shotRaw(...a));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const results = [];
const claim = (n, title, ok, detail) => { results.push({ n, ok }); console.log(`${ok ? "✓" : "✗"} ${n} ${title}${detail ? "  — " + detail : ""}`); };

const Q = (p) => `document.querySelector('[data-hw-probe="${p}"]')`;
const FR = (p) => `(() => { const el = ${Q(p)}; if (!el) return null; el.scrollIntoView({block:'center'}); const cs = getComputedStyle(el);
  return { rects: [...el.getClientRects()].map(r => ({ l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height })),
    bdb: cs.boxDecorationBreak || cs.webkitBoxDecorationBreak, pl: parseFloat(cs.paddingLeft), pr: parseFloat(cs.paddingRight), rad: cs.borderTopLeftRadius,
    shadow: cs.boxShadow, bgColor: cs.backgroundColor, display: cs.display, td: cs.textDecorationLine, tdur: cs.transitionDuration, tprop: cs.transitionProperty,
    fw: cs.fontWeight, color: cs.color, blend: cs.mixBlendMode, bb: cs.borderBottomWidth + ' ' + cs.borderBottomStyle + ' ' + cs.borderBottomColor }; })()`;
const get = (p) => ev(FR(p));
const sum = (rs) => rs.reduce((s, r) => s + r.w, 0);
/* 瀏覽器轉 sRGB：任何 CSS 色（含 oklch、color(srgb …)）→ [r,g,b] */
const TO_RGB = `const toRGB = (c) => { const cv = (window.__cv ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 })); const x = cv.getContext('2d', { willReadFrequently: true }); x.clearRect(0,0,1,1); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0,0,1,1); return [...x.getImageData(0,0,1,1).data].slice(0,3); };
  const lum = (c) => { const v = toRGB(c).map(x => x/255).map(x => x <= .03928 ? x/12.92 : ((x+.055)/1.055)**2.4); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  const varRGB = (el, name) => { const t = document.createElement('i'); t.style.cssText = 'position:absolute;color:var(' + name + ')'; el.append(t); const c = getComputedStyle(t).color; t.remove(); return toRGB(c); };   /* 🔴 getPropertyValue 回的是未解析的 light-dark() 字串，canvas 吃不下會回黑 —— 讓瀏覽器在該元素的語境解析 */
  const shadowColor = (s) => (s.match(/(rgba?\\([^)]*\\)|oklch\\([^)]*\\)|color\\([^)]*\\))/) || [null])[0];`;

/* 同一元素切 clone／slice 各截一次，回傳兩張 base64 是否相同（_hw-pixels 的 bundle 版）*/
async function toggleSame(p) {
  const out = {};
  for (const mode of ["clone", "slice"]) {
    const clip = await ev(`(() => { const el = ${Q(p)}; el.scrollIntoView({block:'center'}); el.style.setProperty('box-decoration-break','${mode}','important'); el.style.setProperty('-webkit-box-decoration-break','${mode}','important');
      const got = getComputedStyle(el).boxDecorationBreak || getComputedStyle(el).webkitBoxDecorationBreak; const r = el.getBoundingClientRect();
      return { got, x: Math.floor(r.x) - 6, y: Math.floor(r.y) - 6, w: Math.ceil(r.width) + 12, h: Math.ceil(r.height) + 12 }; })()`);
    if (clip.got !== mode) return { err: `植入沒生效：要 ${mode} 讀到 ${clip.got}` };   /* G-199：植入生效的證據 */
    await sleep(120);
    out[mode] = await shotRaw(clip.x, clip.y, clip.w, clip.h);
  }
  await ev(`(() => { const el = ${Q(p)}; el.style.removeProperty('box-decoration-break'); el.style.removeProperty('-webkit-box-decoration-break'); })()`);
  /* 逐像素比，不比 PNG 位元組；回報差異像素數與位置（除錯用）*/
  const A = decodePng(out.clone), B = decodePng(out.slice); let diff = 0; const where = [];
  if (A.w !== B.w || A.h !== B.h) return { same: false, a: out.clone.length, b: out.slice.length, diff: -1, where: [`尺寸 ${A.w}x${A.h}/${B.w}x${B.h}`] };
  let maxCh = 0;
  for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const a = A.px(x, y), b = B.px(x, y); const m = Math.max(...[0, 1, 2].map((i) => Math.abs(a[i] - b[i]))); if (m > 0) { diff++; maxCh = Math.max(maxCh, m); if (where.length < 2) where.push(`${x},${y}:${a}→${b}`); } }
  if (process.env.DUMP) { const fs = await import('node:fs'); fs.writeFileSync(`/tmp/_hw-${p}-clone.png`, Buffer.from(out.clone, 'base64')); fs.writeFileSync(`/tmp/_hw-${p}-slice.png`, Buffer.from(out.slice, 'base64')); }
  return { same: diff === 0, maxCh, a: out.clone.length, b: out.slice.length, diff, where, w: A.w, h: A.h };
}

/* 停掉 transition（截圖不可撞到動畫中途）—— 只在像素主張期間 */
const freeze = () => ev(`(() => { const s = document.createElement('style'); s.id = '__freeze'; s.textContent = '*{transition:none!important}'; document.head.append(s); })()`);
const unfreeze = () => ev(`document.getElementById('__freeze')?.remove()`);

await open(1440);

/* ① 前提：並排的每個探針都真的斷成 ≥2 段，且左右欄段數相同（G-195：不然後面是空集合全稱為真）*/
const pairs = ["link", "code", "hit", "blur"];
const F = {}; for (const k of pairs) for (const s of ["clone", "slice"]) F[`${k}-${s}`] = await get(`${k}-${s}`);
const bad = pairs.filter((k) => !F[`${k}-clone`] || !F[`${k}-slice`] || F[`${k}-clone`].rects.length < 2 || F[`${k}-clone`].rects.length !== F[`${k}-slice`].rects.length);
claim("①", "八個並排探針在 1440 都斷成 ≥2 段、左右欄段數相同", !bad.length, bad.length ? "不成立：" + bad.join("、") : pairs.map((k) => `${k}:${F[k + "-clone"].rects.length}/${F[k + "-slice"].rects.length}`).join(" "));

/* ② 🔴 核心主張一：1.5px 陰影底線的 clone 是空宣告 —— 同一元素 clone/slice 截圖相同
      自證：同一支取樣器對 kit-blur（0 2px 4px）必須量出不同，否則「相同」可能只是取樣器瞎了
      🔴 判準是「最大通道差 ≤ 1」不是「位元組相同」：DPR 1 下 1.5px 會落在半個像素列上，
         clone 與 slice 兩條繪製路徑對那一列的抗鋸齒偶爾差 1 階（實測 3 次有 2 次 160,160,253→252、185 px，全在 y=55 那列）。
         DPR 2（1.5px＝3 裝置像素，沒有半像素）必須**完全相同**—— 原站 _hw-pixels 就是 DPR 2 量的。
         模糊對照的最大通道差必須 ≥ 20，兩者差一個數量級才算有鑑別力。 */
{
  const L = F["link-clone"];
  const t1 = await toggleSame("link-clone"), b1 = await toggleSame("blur-clone");
  await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false }); await sleep(300);
  const t2 = await toggleSame("link-clone"), b2 = await toggleSame("blur-clone");
  await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(300);
  const shapeOk = /0px 1\.5px 0px 0px$/.test(L.shadow.trim()) && L.td === "none" && L.bdb === "clone" && L.pl === 0 && L.pr === 0;
  const errs = [t1, b1, t2, b2].map((x) => x.err).filter(Boolean);
  claim("②", "1.5px 陰影底線：clone／slice 視覺一致（DPR2 逐像素相同、DPR1 最大差 ≤1 階）；模糊陰影差 ≥20 階（取樣器自證）",
    !errs.length && t2.diff === 0 && t1.maxCh <= 1 && b1.maxCh >= 20 && b2.maxCh >= 20 && shapeOk,
    `${errs.join(" ")}DPR1 差 ${t1.diff}px max ${t1.maxCh}｜DPR2 差 ${t2.diff}px max ${t2.maxCh}｜blur DPR1 max ${b1.maxCh}／DPR2 max ${b2.maxCh}｜shadow ${L.shadow}｜padding ${L.pl}/${L.pr}`);
}

/* ③ 核心主張二（幾何）：code 晶片每段都拿到左右 padding ⇒ Σ寬(clone) − Σ寬(slice) ＝ (pl+pr)×(段數−1)
      右欄 slice 必須照「沒多出來」—— 自帶對照 */
{
  const c = F["code-clone"], s = F["code-slice"];
  const ok1 = c && s && c.rects.length >= 2 && s.rects.length === c.rects.length;
  const want = ok1 ? (c.pl + c.pr) * (c.rects.length - 1) : NaN, got = ok1 ? sum(c.rects) - sum(s.rects) : NaN;
  claim("③", "code 晶片：clone 每段都有 6px 左右 padding", ok1 && c.bdb === "clone" && s.bdb === "slice" && c.pl === 6 && Math.abs(got - want) < 0.75,
    `bdb ${c?.bdb}/${s?.bdb}、padding ${c?.pl}/${c?.pr}、Σclone−Σslice＝${got.toFixed?.(2)}，應為 ${want}`);
}

/* ④ 核心主張三（像素）：擴張環 0 0 0 2px —— 第一段右緣外 1px：clone 是環色（閉合）、slice 是頁面底（開口）*/
{
  const ring = await ev(`(() => { ${TO_RGB} return varRGB(${Q("hit-clone")}, '--hw-hit-ring'); })()`);
  const bg = await ev(`(() => { ${TO_RGB} return toRGB(getComputedStyle(document.body).backgroundColor); })()`);
  const edge = async (p) => { await get(p); const f = await get(p); const r = f.rects[0]; if (!r) return null; const mid = Math.floor((r.t + r.b) / 2);
    const img = await shot(Math.floor(r.r), mid - 1, 3, 3); return img.px(1, 1); };
  const c = await edge("hit-clone"), s = await edge("hit-slice");
  const cOk = c && dist(c, ring) < 60, sOk = s && dist(s, bg) < 30;
  claim("④", "命中環：第一段右緣 clone 閉合（環色）／slice 開口（底色）", cOk && sOk && /0px 0px 0px 2px$/.test(F["hit-clone"].shadow.trim()),
    `clone ${c}（環 ${ring}）｜slice ${s}（底 ${bg}）｜shadow ${F["hit-clone"].shadow}`);
}
await unfreeze();

/* ⑤ hover：底線消失（原站 box-shadow: transparent）。用真的滑鼠移動，不用 forcePseudoState（G-176：它不影響 getComputedStyle）*/
{
  const r = await ev(`(() => { const el = ${Q("link-prose")}; el.scrollIntoView({block:'center'}); const b = el.getClientRects()[0]; return { x: b.left + 4, y: (b.top + b.bottom) / 2 }; })()`);
  const before = (await get("link-prose")).shadow;
  await S("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.x, y: r.y }); await sleep(450);
  const hov = await ev(`(() => { const el = ${Q("link-prose")}; return { m: el.matches(':hover'), s: getComputedStyle(el).boxShadow }; })()`);
  await S("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 }); await sleep(300);
  const transparentOrZero = /rgba\(0, 0, 0, 0\)|transparent/.test(hov.s) || hov.s === "none";
  claim("⑤", "hover：連結的陰影底線消失、transition 走 box-shadow .2s", hov.m && transparentOrZero && !/rgba\(0, 0, 0, 0\)/.test(before) && /box-shadow/.test(F["link-clone"].tprop) && F["link-clone"].tdur === "0.2s",
    `:hover ${hov.m}｜平時 ${before}｜hover ${hov.s}｜transition ${F["link-clone"].tprop} ${F["link-clone"].tdur}`);
}

/* ⑥ 連結包 code：連結本身無底線、晶片底邊 2px solid primary（原站 :has(> code)）*/
{
  const r = await ev(`(() => { const a = ${Q("codelink")}, c = a.querySelector('code'); const ca = getComputedStyle(a), cc = getComputedStyle(c);
    return { a: ca.boxShadow, bb: cc.borderBottomWidth + ' ' + cc.borderBottomStyle, bbc: cc.borderBottomColor, primary: getComputedStyle(document.documentElement).getPropertyValue('--hw-primary').trim(), rad: cc.borderRadius }; })()`);
  const pr = await ev(`(() => { ${TO_RGB} return [toRGB('${r.bbc}'), varRGB(${Q("codelink")}, '--hw-primary')]; })()`);
  claim("⑥", "連結包 code：連結陰影透明、晶片 border-bottom 2px solid primary、圓角 3 3 1 1", /rgba\(0, 0, 0, 0\)|transparent|none/.test(r.a) && r.bb === "2px solid" && dist(pr[0], pr[1]) < 2 && r.rad === "3px 3px 1px 1px",
    `a ${r.a}｜code ${r.bb} ${r.bbc}｜radius ${r.rad}`);
}

/* ⑦ callout 只換 --hw-primary：裡面連結的底線色＝該語意色，而且**沒有任何 callout 專屬的連結規則**
      走訪器同時走 @import 子表；自證：對 link-prose 至少命中 1 條 box-shadow 規則 */
{
  const r = await ev(`(() => { ${TO_RGB}
    const rulesFor = (el) => { const hits = []; let n = 0; const w = (l) => { for (const x of l) { n++; if (x.styleSheet) w(x.styleSheet.cssRules); if (x.cssRules) w(x.cssRules);
      if (x.selectorText && x.style && x.style.boxShadow && !/:hover|:has/.test(x.selectorText)) { try { if (el.matches(x.selectorText)) hits.push(x.selectorText); } catch {} } } };
      for (const s of document.styleSheets) { try { w(s.cssRules); } catch { hits.push('BLOCKED'); } } return { hits, n }; };
    const P = rulesFor(${Q("link-prose")}), I = rulesFor(${Q("link-info")}), W = rulesFor(${Q("link-warning")});
    const sc = (p) => toRGB(shadowColor(getComputedStyle(document.querySelector('[data-hw-probe="' + p + '"]')).boxShadow));
    const acc = (box) => varRGB(document.querySelector('[data-hw-probe="' + box + '"]'), '--hw-primary');
    return { P: P.hits, I: I.hits, W: W.hits, n: P.n, info: sc('link-info'), warn: sc('link-warning'), prose: sc('link-prose'), infoAcc: acc('callout-info'), warnAcc: acc('callout-warning') }; })()`);
  const same = JSON.stringify(r.P) === JSON.stringify(r.I) && JSON.stringify(r.P) === JSON.stringify(r.W);
  /* 🔴 第一版要求 info 也跟正文差 >30 —— 但原站 light 的 info-500 #4433FF 跟 primary #4242FA 本來只差 Δ16（原站實值）。
        info 只驗「等於自己的 accent」；「確實換了色」由 warning 負責（Δ>30）*/
  const colorsOk = dist(r.info, r.infoAcc) < 2 && dist(r.warn, r.warnAcc) < 2 && dist(r.warn, r.prose) > 30;
  claim("⑦", "callout 只重設 --hw-primary：底線色跟著換，連結規則與正文完全相同", same && r.P.length > 0 && r.n > 30 && colorsOk,
    `規則 正文[${r.P.join("、")}] info[${r.I.join("、")}] warning[${r.W.join("、")}]｜走過 ${r.n}｜色 正文 ${r.prose} info ${r.info}/${r.infoAcc} warn ${r.warn}/${r.warnAcc}`);
}

/* ⑧ 不會斷的東西不寫：kbd 是 inline-block，任何命中它的規則都沒有 box-decoration-break（自證：code 命中 >0）*/
{
  const r = await ev(`(() => { const walk = (el) => { const hits = []; let n = 0; const w = (l) => { for (const x of l) { n++; if (x.styleSheet) w(x.styleSheet.cssRules); if (x.cssRules) w(x.cssRules); if (x.selectorText && /box-decoration-break/.test(x.cssText)) { try { if (el.matches(x.selectorText)) hits.push(x.selectorText); } catch {} } } };
      for (const s of document.styleSheets) { try { w(s.cssRules); } catch { hits.push('BLOCKED'); } } return { hits, n }; };
    const k = ${Q("kbd")}, c = ${Q("code")}; const K = walk(k), C = walk(c); return { display: getComputedStyle(k).display, hits: K.hits, n: K.n, codeHits: C.hits.length }; })()`);
  claim("⑧", "kbd（inline-block）不宣告 box-decoration-break", r.display === "inline-block" && !r.hits.length && r.codeHits > 0 && r.n > 30,
    `display ${r.display}｜命中 ${r.hits.join("、") || "無"}｜自證：走過 ${r.n} 條、code 命中 ${r.codeHits}`);
}

/* ⑨ 雙主題：OS 深色 → 頁底 #0D0F12、底線 #809FFF、晶片 lighten；data-color-mode 可在淺色 OS 下強制深色 */
{
  const read = () => ev(`(() => { ${TO_RGB} return { bg: toRGB(getComputedStyle(document.body).backgroundColor), line: toRGB(shadowColor(getComputedStyle(${Q("link-prose")}).boxShadow)), blend: getComputedStyle(${Q("code")}).mixBlendMode, ink: toRGB(getComputedStyle(document.body).color) }; })()`);
  const L = await read();
  await open(1440, "dark"); const D = await read();
  await open(1440, "light"); await ev(`document.documentElement.dataset.colorMode = 'dark'`); await sleep(450); const A = await read();   /* 🔴 第一版等 100ms：底線 transition .2s 還沒走完，量到中途色 116,141,254 */
  await open(1440, "light");   /* 不用 delete 屬性還原：那會再觸發一次 transition，下一條（⑩）量到中途色 */
  const eq = (a, b) => dist(a, b) < 2;
  const ok = eq(L.bg, [255, 255, 255]) && eq(L.line, [66, 66, 250]) && L.blend === "darken"
    && eq(D.bg, [13, 15, 18]) && eq(D.line, [128, 159, 255]) && D.blend === "lighten"
    && eq(A.bg, D.bg) && eq(A.line, D.line) && A.blend === "lighten";
  claim("⑨", "雙主題：OS 深淺色各自正確、data-color-mode=dark 在淺色 OS 下強制成立", ok,
    `light bg ${L.bg} line ${L.line} ${L.blend}｜dark ${D.bg} ${D.line} ${D.blend}｜attr ${A.bg} ${A.line} ${A.blend}`);
}

/* ⑩ 對比（兩個主題）：字 ≥4.5（disabled 也算：WCAG 豁免它，但本份要求讀得到 —— 第一版 opacity .5 在 dark 下讀不出）；🔴 連結的 1.5px 底線是唯一辨識線索（字色＝正文色）⇒ 底線對底色 ≥3（WCAG 1.4.11 非文字）*/
{
  const one = () => ev(`(() => { ${TO_RGB}
    const q = (s) => getComputedStyle(document.querySelector(s)); const bg = getComputedStyle(document.body).backgroundColor;
    const hero = q('.hw-hero').backgroundColor; const card = q('.hw-card').backgroundColor;
    const lineOn = (p, b) => cr(shadowColor(getComputedStyle(${"document.querySelector('[data-hw-probe=\"' + p + '\"]')"}).boxShadow), b);
    const cin = q('[data-hw-probe="callout-info"]').backgroundColor, cwa = q('[data-hw-probe="callout-warning"]').backgroundColor;
    return { body: cr(q('.hw-prose p').color, bg), muted: cr(q('.hw-compare figcaption').color, bg), heroMeta: cr(q('.hw-hero .hw-meta').color, hero), h1: cr(q('.hw-h1').color, hero),
      h2: cr(q('.hw-h2').color, bg), code: cr(q('[data-hw-probe="code"]').color, q('[data-hw-probe="code"]').backgroundColor),
      btn: cr(q('.hw-btn').color, q('.hw-btn').backgroundColor), btnDisabled: cr(q('[data-hw-probe="btn-disabled"]').color, q('[data-hw-probe="btn-disabled"]').backgroundColor), card: cr(q('.hw-card').color, card), calloutInfo: cr(q('[data-hw-probe="callout-info"] p').color, cin),
      'line·body': lineOn('link-prose', bg), 'line·hero': lineOn('hero-link', hero), 'line·info': lineOn('link-info', cin), 'line·warning': lineOn('link-warning', cwa),
      'line·card': cr(shadowColor(getComputedStyle(document.querySelector('.hw-card a')).boxShadow), card) }; })()`);
  const L = await one(); await open(1440, "dark"); const D = await one(); await open(1440, "light");
  const low = [];
  for (const [tag, o] of [["L", L], ["D", D]]) for (const [k, v] of Object.entries(o)) if (v < (k.startsWith("line") ? 3 : 4.5)) low.push(`${tag}:${k} ${v.toFixed(2)}`);
  claim("⑩", "對比：文字 ≥4.5、連結底線對底色 ≥3（兩個主題）", !low.length,
    (low.length ? "不足 " + low.join("、") + "｜" : "") + "L " + Object.entries(L).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(" ") + "｜D " + Object.entries(D).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(" "));
}

/* ⑪ forced-colors：box-shadow 被拿掉 ⇒ 連結必須換回 text-decoration，否則與正文無法分辨 */
{
  await media([{ name: "forced-colors", value: "active" }]); await sleep(200);
  const a = await get("link-prose"), h = await get("hit-clone");
  const outline = await ev(`getComputedStyle(${Q("hit-clone")}).outlineStyle`);
  await media(); await sleep(100);
  claim("⑪", "forced-colors：連結 underline、命中環改 outline", a.td === "underline" && outline === "solid", `link td ${a.td}｜hit outline ${outline}`);
}

/* ⑫ reduced-motion：連結 transition 0s */
{
  await media([{ name: "prefers-reduced-motion", value: "reduce" }]); await sleep(150);
  const a = await get("link-prose"); await media(); await sleep(100);
  claim("⑫", "reduced-motion：連結 transition 0s", a.tdur.split(",").every((d) => parseFloat(d) === 0), `transition-duration ${a.tdur}`);
}

/* ⑬ print：陰影底線換回 text-decoration */
{
  await media([], "print"); await sleep(150);
  const a = await get("link-prose"); await media(); await sleep(100);
  claim("⑬", "print：連結 box-shadow none、underline", a.td === "underline" && a.shadow === "none", `td ${a.td}｜shadow ${a.shadow}`);
}

/* ⑭ 390 寬：正文連結與 code 晶片在窄螢幕真的斷，且晶片 padding 公式仍成立（用同元素切換量幾何）*/
{
  await open(390);
  const lk = await get("link-prose");
  const geo = await ev(`(() => { const el = ${Q("code-clone")}; const w = () => [...el.getClientRects()].reduce((s, r) => s + r.width, 0); const n = el.getClientRects().length;
    const a = w(); el.style.setProperty('box-decoration-break','slice','important'); el.style.setProperty('-webkit-box-decoration-break','slice','important'); const b = w(); el.removeAttribute('style'); return { n, d: a - b }; })()`);
  claim("⑭", "390 寬：正文連結斷行；code 晶片每個斷點多 12px（clone）", lk.rects.length >= 2 && geo.n >= 2 && Math.abs(geo.d - 12 * (geo.n - 1)) < 0.75,
    `連結 ${lk.rects.length} 段｜code ${geo.n} 段 Δ${geo.d.toFixed(2)}，應為 ${12 * (geo.n - 1)}`);
  await open(1440);
}

/* ⑮ 字型零載入：CSSOM 沒有任何 @font-face、assets/ 沒有字型檔；堆疊首位保留原站字型名 */
{
  const r = await ev(`(() => { let faces = 0, n = 0; const w = (l) => { for (const x of l) { n++; if (x.styleSheet) w(x.styleSheet.cssRules); if (x.cssRules) w(x.cssRules); if (x.constructor.name === 'CSSFontFaceRule') faces++; } };
    for (const s of document.styleSheets) { try { w(s.cssRules); } catch {} } return { faces, n, fam: getComputedStyle(document.body).fontFamily, mono: getComputedStyle(${Q("code")}).fontFamily }; })()`);
  const files = existsSync(join(BUNDLE, "assets")) ? readdirSync(join(BUNDLE, "assets"), { recursive: true }).filter((f) => /\.(woff2?|ttf|otf)$/i.test(String(f))) : [];
  claim("⑮", "零載入：無 @font-face、無字型檔；堆疊首位 Wotfard／Cartograph CF", r.faces === 0 && r.n > 30 && !files.length && /^Wotfard/.test(r.fam) && /^"Cartograph CF"/.test(r.mono) && existsSync(join(BUNDLE, ".no-webfonts")),
    `@font-face ${r.faces}（走過 ${r.n}）｜字型檔 ${files.length}｜body ${r.fam.slice(0, 30)}…｜mono ${r.mono.slice(0, 30)}…`);
}

const red = results.filter((r) => !r.ok).map((r) => r.n);
console.log(`\n${results.length - red.length}/${results.length} 成立${red.length ? "  紅：" + red.join(" ") : ""}`);
reap(); process.exit(red.length ? 1 : 0);
