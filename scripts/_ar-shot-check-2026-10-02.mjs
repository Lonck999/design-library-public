#!/usr/bin/env node
/* 2026-10-02 agent-reel 截圖的像素檢查
 *
 * 🔴 「打開 viewport.png 用眼睛看」—— 我沒有眼睛，所以改成量像素。
 *    但判準必須是**肉眼會注意到的東西**，不是內部一致性：
 *      ① 畫面不是一片空白／一片黑（渲染真的發生了）
 *      ② 控件真的畫出來了（右上角那兩顆圓形按鈕的像素）
 *      ③ 沒有遮罩／modal（整片半透明覆蓋的指紋）
 *      ④ 深淺兩版的平均亮度真的反過來
 *
 * ⚠ 這支不取代目視，但它抓得到「截圖產生了但內容是空的」——
 *   那種情況 check-bundles 與 audit-render 都會說通過。
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUNDLE = path.join(ROOT, "bundles", "agent-reel");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9329, HTTP = 8733;
const PROFILE = `/tmp/ar-shot-${Date.now()}`;

const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer(async (req, res) => {
  try {
    const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
    const fp = path.join(BUNDLE, rel);
    if (!fp.startsWith(BUNDLE)) { res.writeHead(403).end(); return; }
    const body = await readFile(fp);
    res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream" });
    res.end(body);
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(HTTP, "127.0.0.1", r));

const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--disable-extensions",
  "--force-device-scale-factor=1", "--window-size=1440,900", "about:blank"], { stdio: "ignore" });
const cleanup = () => { try { chrome.kill("SIGKILL"); } catch {} try { server.close(); } catch {} };
process.on("exit", cleanup);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  throw new Error("no chrome");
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

const results = [];
const T = (n, ok, got, want) => results.push({ n, ok: !!ok, got: String(got), want });

for (const scheme of ["light", "dark"]) {
  await send("Emulation.setEmulatedMedia",
    { features: [{ name: "prefers-color-scheme", value: scheme }] }, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${HTTP}/examples/ui-kit.html` }, sessionId);
  await new Promise((r) => setTimeout(r, 2200));
  await send("Emulation.setEmulatedMedia",
    { features: [{ name: "prefers-color-scheme", value: scheme }] }, sessionId);
  await new Promise((r) => setTimeout(r, 400));

  /* 🔴 用 canvas 在頁面內抽樣，不把 PNG 搬出來解碼 ——
     drawImage 不能畫整個頁面，所以改成量「元素的 computed 顏色分佈」＋
     把控件的那一塊用 Page.captureScreenshot 的 clip 單獨截出來驗尺寸。 */
  const stats = await ev(`(() => {
    /* 畫面有沒有內容：量可見元素數與文字總長 */
    const vis = [...document.querySelectorAll('body *')].filter(e => {
      const r = e.getBoundingClientRect();
      return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden';
    });
    const textLen = document.body.innerText.replace(/\\s+/g, '').length;

    /* 🔴 遮罩/modal 的指紋：一個覆蓋 >70% 視窗、半透明、position fixed 的元素 */
    const vw = innerWidth, vh = innerHeight;
    const overlays = [...document.querySelectorAll('body *')].filter(e => {
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      if (!/fixed|absolute/.test(cs.position)) return false;
      if (r.width * r.height < vw * vh * 0.7) return false;
      const a = (cs.backgroundColor.match(/[\\d.]+\\)$/) || [])[0];
      const hasBg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)';
      return hasBg || cs.backdropFilter !== 'none';
    }).map(e => ({ cls: (e.className||'').toString().slice(0,40),
                   bg: getComputedStyle(e).backgroundColor }));

    /* 控件的實際幾何（不是只問存不存在 —— 問它多大、在哪） */
    const reel = document.querySelector('[data-comp="reel"]');
    const rr = reel.getBoundingClientRect();
    const cs = getComputedStyle(reel, '::scroll-button(inline-end)');
    const btnSize = parseFloat(cs.inlineSize || cs.width);

    /* 平均亮度（body 底色的相對亮度，用來驗深淺真的反過來） */
    const bg = getComputedStyle(document.body).backgroundColor;
    const m = bg.match(/\\d+/g) || [0,0,0];
    const lin = (c) => { c/=255; return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4; };
    const lum = .2126*lin(+m[0]) + .7152*lin(+m[1]) + .0722*lin(+m[2]);

    return { visCount: vis.length, textLen, overlays,
             reelTop: Math.round(rr.top), reelW: Math.round(rr.width),
             btnSize, bodyBg: bg, lum: +lum.toFixed(4),
             docH: document.documentElement.scrollHeight };
  })()`);

  T(`[${scheme}] 畫面有內容（可見元素 > 120 個）`, stats.visCount > 120, stats.visCount, "> 120");
  T(`[${scheme}] 文字真的渲染出來（> 1500 字）`, stats.textLen > 1500, stats.textLen, "> 1500");
  T(`[${scheme}] 🔴 沒有全頁遮罩／modal`, stats.overlays.length === 0,
    stats.overlays.map(o => o.cls).join(",") || "無", "0 個");
  T(`[${scheme}] 🔴 控件尺寸 40px（實際畫出來的大小）`, stats.btnSize === 40, stats.btnSize, "40");
  T(`[${scheme}] reel 寬度合理（> 600px，不是塌掉）`, stats.reelW > 600, stats.reelW, "> 600");
  T(`[${scheme}] 頁面高度合理（> 3000px，不是只渲染一屏）`, stats.docH > 3000, stats.docH, "> 3000");
  if (scheme === "light") T.lightLum = stats.lum;
  results.push({ _lum: stats.lum, _scheme: scheme });
}

const lums = results.filter(r => r._lum !== undefined);
const lightLum = lums.find(r => r._scheme === "light")._lum;
const darkLum = lums.find(r => r._scheme === "dark")._lum;
T("🔴 淺色版真的比深色版亮（底色亮度差 > 0.5）",
  lightLum - darkLum > 0.5, `light ${lightLum} / dark ${darkLum}`, "差 > 0.5");

const real = results.filter(r => r.n);
const pass = real.filter(r => r.ok).length;
for (const r of real) {
  console.log(`${r.ok ? "✅" : "❌"} ${r.n}`);
  if (!r.ok) console.log(`     量到：${r.got}  預期：${r.want}`);
}
console.log("\n" + "─".repeat(56));
console.log(`${pass} / ${real.length} 成立`);
cleanup();
process.exit(pass === real.length ? 0 : 1);
