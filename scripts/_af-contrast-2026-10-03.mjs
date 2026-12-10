#!/usr/bin/env node
/* 2026-10-03 查「1 個按鈕文字對比低於 AA」到底是真缺陷還是量法誤報
 *
 * 🔴 起因：我原本在 components.css 裡寫的理由是錯的 ——
 *    我說那顆是「btn-neutral 的 disabled，文字 alpha 0.5」，
 *    但 draft 實際顯示低對比的是 contrast=1.07 的 "More details"：
 *      cls   = btn btn-block group btn-outline mt-6 shadow-none
 *      color = oklch(0.97807 0.029 256.847)   ← 近白
 *      bg    = rgba(0, 0, 0, 0)               ← 🔴 透明
 *      contrastBasis = page-background        ← 於是拿「白色頁面底」去比
 *
 * 假設：它在一個自己有深色底的區塊裡（outline 按鈕本身透明），
 *      所以實際對比很高，是 extract 沒有往上層找有效底色。
 *      —— 與 KNOWN-ISSUES 2026-09-25「effBg 走不到 html」同型。
 *
 * 判準：往上層走找第一個不透明的背景，算真實對比。
 *      > 4.5 ⇒ 量法誤報（我不該改設計）
 *      < 4.5 ⇒ 真缺陷（我要在 bundle 裡改掉）
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9352;
const PROFILE = `/tmp/af-contrast-${Date.now()}`;
const URL_ = "https://api.example.com/components/dropdown/";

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
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id; pend.set(i, (m) => (m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)));
  ws.send(JSON.stringify({ id: i, method, params, sessionId }));
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId: S } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Page.enable", {}, S);
await send("Runtime.enable", {}, S);
await send("Page.navigate", { url: URL_ }, S);
await sleep(9000);

const r = await send("Runtime.evaluate", {
  expression: `(() => {
    /* 解析 computed 顏色（瀏覽器都回 oklch/oklab/rgb），用 canvas 轉成 rgb */
    /* 🔴 canvas 的 fillStyle 不會把 oklch()/oklab() 轉成 rgb（回傳原字串），
       所以改用「畫到 1x1 canvas 再讀像素」—— 那是瀏覽器自己的轉換，
       對任何合法色彩函式都有效。alpha 另外從字串尾端讀回來。 */
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    const toRgb = (c) => {
      if (!c || c === "transparent") return [0,0,0,0];
      ctx.clearRect(0,0,1,1);
      ctx.fillStyle = "#000";
      ctx.fillStyle = c;
      if (ctx.fillStyle === "#000" && !/^#0{3,6}$|black/i.test(c.trim())) {
        /* fillStyle 沒吃下這個值 ⇒ 不是 canvas 認得的格式 */
      }
      ctx.fillRect(0,0,1,1);
      const d = ctx.getImageData(0,0,1,1).data;
      return [d[0], d[1], d[2], d[3]/255];
    };
    const lum = ([r,g,b]) => {
      const f = (v) => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); };
      return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);
    };
    const contrast = (a,b) => {
      const [l1,l2] = [lum(a),lum(b)].sort((x,y)=>y-x);
      return (l1+0.05)/(l2+0.05);
    };
    const flatten = (fg, bg) => fg[3]>=1 ? fg
      : [0,1,2].map(i => Math.round(fg[i]*fg[3] + bg[i]*(1-fg[3]))).concat([1]);

    /* 🔴 往上層走找第一個不透明的背景 —— extract 少的就是這一步 */
    const effectiveBg = (el) => {
      let n = el, chain = [];
      while (n && n !== document.documentElement.parentNode) {
        const cs = getComputedStyle(n);
        const c = toRgb(cs.backgroundColor);
        chain.push({ el: n.tagName.toLowerCase() +
          (typeof n.className==="string" && n.className ? "."+n.className.trim().split(/\\s+/).slice(0,2).join(".") : ""),
          bg: cs.backgroundColor, alpha: c?c[3]:null,
          dataTheme: n.getAttribute && n.getAttribute("data-theme") });
        if (c && c[3] > 0) return { bg: c, chain };
        n = n.parentElement;
      }
      return { bg: [255,255,255,1], chain };
    };

    const out = [];
    for (const b of document.querySelectorAll("button, a.btn, .btn")) {
      const txt = (b.textContent||"").trim().replace(/\\s+/g," ").slice(0,30);
      if (!txt.includes("More details")) continue;
      const cs = getComputedStyle(b);
      const fg = toRgb(cs.color);
      const own = toRgb(cs.backgroundColor);
      const eff = effectiveBg(b);
      const rect = b.getBoundingClientRect();
      out.push({
        text: txt, cls: (b.className||"").toString().slice(0,70),
        color: cs.color, ownBg: cs.backgroundColor, ownBgAlpha: own?own[3]:null,
        effectiveBg: cs.backgroundColor === "rgba(0, 0, 0, 0)"
          ? \`rgb(\${eff.bg.slice(0,3).join(",")})\` : cs.backgroundColor,
        ancestorChain: eff.chain.slice(0, 6),
        CONTRAST_vs_pageWhite: +contrast(flatten(fg,[255,255,255,1]), [255,255,255,1]).toFixed(2),
        CONTRAST_vs_effectiveBg: +contrast(flatten(fg,eff.bg), eff.bg).toFixed(2),
        size: [Math.round(rect.width), Math.round(rect.height)],
        visible: rect.width>0 && rect.height>0,
      });
    }
    return out;
  })()`,
  returnByValue: true,
}, S);

console.log("RAW:", JSON.stringify(r).slice(0,1500));
console.log(JSON.stringify(r.result?.value, null, 1));
ws.close();
process.exit(0);
