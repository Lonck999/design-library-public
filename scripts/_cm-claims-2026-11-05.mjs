#!/usr/bin/env node
/* 2026-11-05 clone-mark 主張驗證 —— 量 computed ＋ 幾何 ＋ 像素，不是 regex
 *
 * 用法：node scripts/_cm-claims-2026-11-05.mjs            # 驗 bundles/clone-mark
 *       BUNDLE_DIR=/tmp/x node scripts/_cm-claims-2026-11-05.mjs   # 驗副本（負向控制用）
 * 退出碼：0 全過；1 有紅；2 腳本自己壞了
 *
 * 設計：ui-kit 的「Clone vs. slice」把同一段標記並排兩欄，右欄 .cm-slice-demo 強制 slice。
 *   ⇒ 每條像素主張都同時量兩欄：右欄必須呈現 slice 的樣子，否則是**取樣器壞了**，不是 bundle 對了（自帶正向對照）。
 * 原站基準（_cm-live-2026-11-05.mjs，polypane.app 390 寬）：
 *   「Deep dive into our social media previews」clone 兩段 260.2＋78.7＝338.9，同元素切 slice 203.8＋131.1＝334.9，差 4＝2×padding 2px×(段數−1)
 */
import { spawn } from "node:child_process";
import { inflateSync } from "node:zlib";
import { readFileSync, existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const BUNDLE = process.env.BUNDLE_DIR || join(ROOT, "bundles", "clone-mark");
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
const profile = mkdtempSync(join(tmpdir(), "_tmp-cm-claims-"));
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
const media = (features = [], type = "") => S("Emulation.setEmulatedMedia", { media: type, features: [{ name: "prefers-color-scheme", value: "light" }, ...features] });
async function open(w = 1440) {
  await S("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
  await media();
  await S("Page.navigate", { url: `${base}/examples/ui-kit.html` }); await sleep(900);
  await ev("document.fonts.ready.then(()=>1)");
}

/* ---- PNG 解碼（含五種 filter；clip 區域要整塊讀，1×1 那招不夠）---- */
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
  return { w, h, px: (x, y) => { const i = y * stride + x * ch; return [out[i], out[i + 1], out[i + 2]]; } };
}
async function shot(x, y, width, height) {
  const sy = await ev("scrollY"); const sx = await ev("scrollX");
  /* 🔴 bulkhead ⑤：clip 是文件座標 */
  const r = await S("Page.captureScreenshot", { format: "png", clip: { x: x + sx, y: y + sy, width, height, scale: 1 } });
  return decodePng(r.data);
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const results = [];
const claim = (n, title, ok, detail) => { results.push({ n, ok }); console.log(`${ok ? "✓" : "✗"} ${n} ${title}${detail ? "  — " + detail : ""}`); };

const FR = (p) => `(() => { const el = document.querySelector('[data-cm-probe="${p}"]'); if (!el) return null; el.scrollIntoView({block:'center'}); const cs = getComputedStyle(el);
  return { rects: [...el.getClientRects()].map(r => ({ l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height })),
    bdb: cs.boxDecorationBreak || cs.webkitBoxDecorationBreak, pl: parseFloat(cs.paddingLeft), pr: parseFloat(cs.paddingRight), rad: cs.borderTopLeftRadius,
    bgSize: cs.backgroundSize, bgImg: cs.backgroundImage, bgColor: cs.backgroundColor, display: cs.display, ws: cs.whiteSpace, td: cs.textDecorationLine,
    tdur: cs.transitionDuration, tprop: cs.transitionProperty, fw: cs.fontWeight, color: cs.color }; })()`;
const get = (p) => ev(FR(p));
const sum = (rs) => rs.reduce((s, r) => s + r.w, 0);

await open(1440);

/* ① 前提：並排的每一個探針都真的斷成 ≥2 段（不然後面所有主張是空集合全稱為真，G-195）*/
const probes = ["link-clone", "link-slice", "mark-clone", "mark-slice", "punch-clone", "punch-slice", "code-clone", "code-slice", "flow"];
const F = {}; for (const p of probes) F[p] = await get(p);
const notBroken = probes.filter((p) => !F[p] || F[p].rects.length < 2);
claim("①", "九個探針在 1440 都斷成 ≥2 段", !notBroken.length, notBroken.length ? "沒斷：" + notBroken.join("、") : probes.map((p) => p + ":" + F[p].rects.length).join(" "));

/* ② clone 的定義（幾何）：每段都拿到左右 padding ⇒ Σ寬(clone) − Σ寬(slice) ＝ (pl+pr)×(段數−1)
      link／mark／code 三組；右欄 slice 必須照「沒有多出來」那個公式（自帶對照）*/
for (const k of ["link", "mark", "code"]) {
  const c = F[k + "-clone"], s = F[k + "-slice"];
  if (!c || !s || c.rects.length < 2 || s.rects.length !== c.rects.length) { claim("②", `${k}：clone 每段都有左右 padding`, false, `段數 clone ${c?.rects.length} / slice ${s?.rects.length}（必須相同且 ≥2）`); continue; }
  const want = (c.pl + c.pr) * (c.rects.length - 1);
  const got = sum(c.rects) - sum(s.rects);
  claim("②", `${k}：clone 每段都有左右 padding`, c.bdb === "clone" && s.bdb === "slice" && c.pl > 0 && Math.abs(got - want) < 0.75,
    `bdb ${c.bdb}/${s.bdb}、Σclone−Σslice＝${got.toFixed(2)}，應為 ${want.toFixed(2)}`);
}

/* ③ 連結底線是背景：平時 100% 2px、hover 撐滿 100% 100%、transition 走 background-size（原站逐字）*/
{
  const L = F["link-clone"];
  const { root } = await S("DOM.getDocument", { depth: -1 });
  const { nodeId } = await S("DOM.querySelector", { nodeId: root.nodeId, selector: '[data-cm-probe="link-clone"]' });
  await S("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["hover"] });
  await sleep(400);   /* 第一版沒等：量到 transition 中途的 100% calc(0% + 2px) 而假紅 */
  const H = await get("link-clone");
  await S("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
  claim("③", "連結底線＝背景 100% 2px，hover → 100% 100%，無 text-decoration", L.bgSize === "100% 2px" && H.bgSize === "100% 100%" && L.td === "none" && /background-size/.test(L.tprop) && /linear-gradient/.test(L.bgImg),
    `平時 ${L.bgSize}／hover ${H.bgSize}／td ${L.td}／transition ${L.tprop} ${L.tdur}`);
}

/* ④ 像素：mark 第一段的右上角 —— clone 有 4px 圓角 ⇒ 角落是頁面底色；slice 是直角切斷 ⇒ 角落是 mark 色 */
async function cornerPx(p) { await get(p); const f = await get(p); const r = f.rects[0];
  if (!r) return { corner: [0, 0, 0], inside: [0, 0, 0] };
  const img = await shot(Math.floor(r.r) - 6, Math.floor(r.t), 6, 6);
  return { corner: img.px(5, 0), inside: img.px(1, 3) }; }
{
  const bg = [0xF7, 0xFA, 0xFF];
  const c = await cornerPx("mark-clone"), s = await cornerPx("mark-slice");
  const cOk = dist(c.corner, bg) < 20 && dist(c.inside, bg) > 20;
  const sOk = dist(s.corner, bg) > 20;                     /* 取樣器自證：slice 那欄角落必須是 mark 色 */
  claim("④", "mark 第一段右上角：clone 圓角（露底色）／slice 直角（mark 色）", cOk && sOk && parseFloat(F["mark-clone"].rad) >= 4,
    `clone 角 ${c.corner} 內 ${c.inside}｜slice 角 ${s.corner}｜radius ${F["mark-clone"].rad}`);
}

/* ⑤ 像素：漸層字每一行都從起點色開始 —— 比較「第 2 行最左的字」與「第 1 行最左的字」的顏色
      clone 兩者接近；slice 第 2 行接著第 1 行後段（更藍）*/
async function leftInk(p, line) {
  const f = await get(p); const r = f.rects[line];
  if (!r) return null;   /* 第一版沒擋：植入 nowrap 後只剩 1 段 ⇒ 整支崩潰、摘要沒印，負向控制讀成「沒紅」*/
  const W = Math.min(40, Math.floor(r.w)), Hh = Math.floor(r.h);
  const img = await shot(Math.floor(r.l), Math.floor(r.t), W, Hh);
  const bg = [0xF7, 0xFA, 0xFF];
  for (let x = 0; x < W; x++) {
    /* 🔴 門檻 90 會先撿到字左緣的反鋸齒淡邊（停點換深色後 clone/slice 兩欄同時假紅）⇒ 只收離底色 ≥160 的實心墨 */
    const col = []; for (let y = 0; y < Hh; y++) { const c = img.px(x, y); if (dist(c, bg) > 160) col.push(c); }
    if (col.length >= 3) { const m = [0, 1, 2].map((i) => Math.round(col.reduce((s, c) => s + c[i], 0) / col.length)); return m; }
  }
  return null;
}
{
  const c1 = await leftInk("punch-clone", 0), c2 = await leftInk("punch-clone", 1);
  const s1 = await leftInk("punch-slice", 0), s2 = await leftInk("punch-slice", 1);
  const dc = c1 && c2 ? dist(c1, c2) : 999, ds = s1 && s2 ? dist(s1, s2) : 0;
  claim("⑤", "漸層字：clone 每行從起點色開始（第 2 行最左≈第 1 行最左），slice 不是", dc < 35 && ds > 45 && F["punch-clone"].ws !== "nowrap",
    `clone Δ${dc.toFixed(1)}（${c1}→${c2}）｜slice Δ${ds.toFixed(1)}（${s1}→${s2}）｜white-space ${F["punch-clone"].ws}`);
}

/* ⑥ 刻意 slice：.cm-flow 的 3px 漸層帶跨行連續 —— 第 2 段帶子左端顏色 ≠ 第 1 段左端（沒有重新開始）*/
{
  const f = F.flow; await get("flow"); const g = await get("flow"); const r1 = g.rects[0], r2 = g.rects[1];
  if (!r1 || !r2) { claim("⑥", ".cm-flow 明寫 slice，漸層帶跨行接續（第 2 段不從綠色重來）", false, `只有 ${g.rects.length} 段`); } else {
  const a = (await shot(Math.floor(r1.l) + 1, Math.floor(r1.b) - 2, 1, 1)).px(0, 0);
  const b = (await shot(Math.floor(r2.l) + 1, Math.floor(r2.b) - 2, 1, 1)).px(0, 0);
  claim("⑥", ".cm-flow 明寫 slice，漸層帶跨行接續（第 2 段不從綠色重來）", f.bdb === "slice" && dist(a, b) > 45, `bdb ${f.bdb}｜第 1 段左 ${a}｜第 2 段左 ${b}｜Δ${dist(a, b).toFixed(1)}`);
  }
}

/* ⑦ 不會斷的東西不寫：.cm-tag 是 inline-block，CSSOM 裡任何命中 .cm-tag 的規則都沒有 box-decoration-break
      🔴 第一版走訪器只看 .cssRules —— styles.css 全是 @import，CSSImportRule 的子表在 .styleSheet，
         於是一條規則都沒走到、⑦ 空集合恆綠（負向控制 tagslice 抓到）。現在同一個走訪器必須在 .cm-link 上找到 clone 當自證。 */
{
  const r = await ev(`(() => { const walk = (el) => { const hits = []; let n = 0; const w = (l) => { for (const x of l) { n++; if (x.styleSheet) w(x.styleSheet.cssRules); if (x.cssRules) w(x.cssRules); if (x.selectorText && el.matches(x.selectorText) && /box-decoration-break/.test(x.cssText)) hits.push(x.selectorText); } };
      for (const s of document.styleSheets) { try { w(s.cssRules); } catch (e) { hits.push('BLOCKED'); } } return { hits, n }; };
    const tag = document.querySelector('[data-cm-probe="tag"]'), link = document.querySelector('[data-cm-probe="link-clone"]');
    const t = walk(tag), l = walk(link); return { display: getComputedStyle(tag).display, hits: t.hits, n: t.n, linkHits: l.hits.length }; })()`);
  claim("⑦", ".cm-tag（inline-block）不宣告 box-decoration-break", r.display === "inline-block" && !r.hits.length && r.linkHits > 0 && r.n > 50,
    `display ${r.display}｜命中 ${r.hits.join("、") || "無"}｜自證：走過 ${r.n} 條、.cm-link 命中 ${r.linkHits}`);
}

/* ⑧ 對比：會出現的字色組合實算（不靠 audit-render）*/
{
  const r = await ev(`(() => {
    const L = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const v = m.slice(0,3).map(x => x/255).map(x => x <= .03928 ? x/12.92 : ((x+.055)/1.055)**2.4); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
    const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
    const bg = getComputedStyle(document.body).backgroundColor;
    const q = (s) => getComputedStyle(document.querySelector(s));
    const hl = 'rgb(189, 231, 246)';   /* rgba(16,175,220,.25) 疊在 #F7FAFF 上 */
    /* 🔴 漸層字畫出來的是停點色，不是 color（退路色）—— 第一版只量了退路色，原站亮色停點 2.3～2.5 照樣過 */
    const stops = {}; for (const el of document.querySelectorAll('.cm-punch')) { const bgc = el.closest('.cm-card') ? getComputedStyle(el.closest('.cm-card')).backgroundColor : bg;
      for (const m of getComputedStyle(el).backgroundImage.matchAll(/rgba?\([^)]*\)/g)) { const k = 'stop ' + m[0]; stops[k] = Math.min(stops[k] ?? 99, cr(m[0], bgc)); } }
    return { ...stops, body: cr(q('.cm-prose').color, bg), lede: cr(q('.cm-lede').color, bg), eyebrow: cr(q('.cm-eyebrow').color, bg), tag: cr(q('.cm-tag').color, 'rgb(230, 240, 249)'),
      cta: cr(q('.cm-btn').color, q('.cm-btn').backgroundColor), ghost: cr(q('.cm-btn--ghost').color, bg), linkHover: cr(q(".cm-prose a:not(.cm-tag)").color, hl), punchFallback: cr(q('.cm-punch').color, bg) }; })()`);
  const low = Object.entries(r).filter(([, v]) => v < 4.5);
  claim("⑧", "字色對比 ≥ 4.5（含漸層字每個停點）", !low.length, Object.entries(r).map(([k, v]) => `${k} ${v.toFixed(2)}`).join("、"));
}

/* ⑨ 字型：Inter 真的載入、900 字重沒被夾成 700（h1 實際用 900 畫）*/
{
  const r = await ev(`(async () => { await document.fonts.ready; const faces = [...document.fonts].filter(f => /Inter/.test(f.family));
    return { loaded: faces.filter(f => f.status === 'loaded').length, ranges: [...new Set(faces.map(f => f.weight))], h1: getComputedStyle(document.querySelector('.cm-h1')).fontWeight }; })()`);
  claim("⑨", "Inter 內嵌已載入、字重範圍含 900", r.loaded > 0 && r.ranges.every((w) => /900/.test(w)) && r.h1 === "900", `loaded ${r.loaded}、weight ${r.ranges.join("/")}、h1 ${r.h1}`);
}

/* ⑩ forced-colors：背景底線會被系統色吃掉 ⇒ 改回真 underline；mark 用 Mark 系統色 */
{
  await media([{ name: "forced-colors", value: "active" }]); await sleep(200);
  const a = await get("link-clone"), m = await get("mark-clone");
  await media(); await sleep(100);
  claim("⑩", "forced-colors：連結 text-decoration underline、mark 不透明", a.td === "underline" && a.bgImg === "none" && !/rgba\(.*, 0\)/.test(m.bgColor), `link td ${a.td} bg ${a.bgImg}｜mark ${m.bgColor}`);
}

/* ⑪ reduced-motion：連結的 background-size 動畫關掉 */
{
  await media([{ name: "prefers-reduced-motion", value: "reduce" }]); await sleep(150);
  const a = await get("link-clone"); await media(); await sleep(100);
  claim("⑪", "reduced-motion：連結 transition 0s", a.tdur.split(",").every((d) => parseFloat(d) === 0), `transition-duration ${a.tdur}`);
}

/* ⑫ print：紙上沒有 hover ⇒ 底線回到 text-decoration，漸層字改實心 */
{
  await media([], "print"); await sleep(150);
  const a = await get("link-clone"), p = await get("punch-clone"); await media(); await sleep(100);
  claim("⑫", "print：連結 underline、漸層字無背景", a.td === "underline" && a.bgImg === "none" && p.bgImg === "none", `link ${a.td}/${a.bgImg}｜punch bg ${p.bgImg}`);
}

/* ⑬ 390 寬：clone 的連結仍斷行且 padding 公式仍成立（窄螢幕才是真正會斷的地方）*/
{
  await open(390);
  const c = await get("link-prose");
  claim("⑬", "390 寬：本文連結斷行且每段都有 padding（clone）", c.rects.length >= 2 && c.bdb === "clone" && c.pl === 2 && c.pr === 2, `段數 ${c.rects.length}、bdb ${c.bdb}、padding ${c.pl}/${c.pr}`);
}

const red = results.filter((r) => !r.ok).map((r) => r.n);
console.log(`\n${results.length - red.length}/${results.length} 成立${red.length ? "  紅：" + red.join(" ") : ""}`);
reap(); process.exit(red.length ? 1 : 0);
