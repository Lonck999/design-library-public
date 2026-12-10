#!/usr/bin/env node
/* 2026-10-05 處置 preflight 的兩條 WARN（G-3：每條都要有交代，不可無視）
 *
 * WARN① 按鈕樣本只有 2 個（<5）→ preflight 提示可能是 shadow DOM 漏抓（G-7）
 *   要驗的是：真的沒有被漏抓的按鈕嗎？
 *   本站的主張是「控件不在 DOM 裡」，所以樣本少**可能是正確的現象**，
 *   但那是推論 —— 必須實際數 DOM 裡的按鈕 ＋ 確認無自訂元素/shadow root。
 *
 * WARN② 1 個按鈕文字對比 3.67 < 4.5
 *   抽到的那顆 sample 是 "CSS Logo A purple square with roun…"，
 *   看起來是 SVG logo 的 <title>/<desc> 無障礙名稱被當成可見文字。
 *   🔴 KNOWN-ISSUES 2026-10-03 OPEN 記著 extract 的對比會誤報，
 *      但那條的根因是「透明底沒往上找祖先」，與這裡不同 ⇒ 要分開驗。
 *      判準：那個元素裡有沒有**真的會算繪出來的文字節點**。
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9343;
const PROFILE = `/tmp/uc-warn-${Date.now()}`;
const url = "https://api.example.com/carousel/horizontal/cards/";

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
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);
const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
};
await send("Page.navigate", { url }, sessionId);
await new Promise((r) => setTimeout(r, 4000));

const R = await evalJs(`(() => {
  const out = {};

  /* ---- WARN① DOM 裡到底有幾個真按鈕、有沒有 shadow DOM ---- */
  const sel = 'button, a, [role=button], [class*="btn"], [class*="cta"]';
  const cands = [...document.querySelectorAll(sel)];
  out.domCandidates = cands.map(el => ({
    tag: el.tagName.toLowerCase(),
    cls: (el.className||'').toString().slice(0,40),
    text: (el.textContent||'').trim().replace(/\\s+/g,' ').slice(0,40),
    w: Math.round(el.getBoundingClientRect().width),
    h: Math.round(el.getBoundingClientRect().height),
  }));
  out.customElements = [...new Set([...document.querySelectorAll('*')]
    .map(e => e.tagName.toLowerCase()).filter(t => t.includes('-')))];
  out.shadowRoots = [...document.querySelectorAll('*')].filter(e => e.shadowRoot).length;

  /* ---- WARN② 那顆 logo 連結裡有沒有可見文字節點 ---- */
  const logo = cands.find(el => /CSS Logo/.test(el.textContent||''));
  if (logo) {
    const walker = document.createTreeWalker(logo, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      const txt = n.nodeValue.trim();
      if (!txt) continue;
      const p = n.parentElement;
      const cs = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      nodes.push({ text: txt.slice(0,40), parent: p.tagName.toLowerCase(),
        display: cs.display, visibility: cs.visibility,
        w: Math.round(r.width), h: Math.round(r.height),
        /* SVG <title>/<desc> 不算繪：它們是無障礙名稱 */
        isSvgMeta: ['title','desc'].includes(p.tagName.toLowerCase()) });
    }
    out.logoTextNodes = nodes;
    out.logoTag = logo.tagName.toLowerCase();
    out.logoRenderedText = logo.innerText || '';   /* innerText 只含算繪出來的 */
  }
  return out;
})()`);

console.log("=".repeat(74));
console.log("WARN① 按鈕樣本只有 2 個 —— 是漏抓還是本站真的沒有按鈕？\n");
console.log(`  DOM 裡符合按鈕選擇器的元素：${R.domCandidates.length} 個`);
for (const c of R.domCandidates) {
  console.log(`    <${c.tag}> .${c.cls || "(無 class)"}  ${c.w}x${c.h}  「${c.text}」`);
}
console.log(`\n  帶連字號的自訂元素：${R.customElements.length ? R.customElements.join(", ") : "(無)"}`);
console.log(`  有 shadowRoot 的元素：${R.shadowRoots}`);
console.log(R.customElements.length === 0 && R.shadowRoots === 0
  ? "  ✅ 無 Web Components / 無 shadow DOM ⇒ 不是 G-7 的漏抓情境。\n     樣本少是**正確的現象**：這個站的控件是 ::scroll-button() 偽元素，沒有 DOM 節點。"
  : "  🔴 有自訂元素或 shadow root ⇒ 可能真的漏抓，要再查");

console.log("\n" + "=".repeat(74));
console.log("WARN② 1 個按鈕文字對比 3.67 < 4.5 —— 是真問題還是誤報？\n");
if (!R.logoTextNodes) {
  console.log("  ⚠ 找不到那顆元素，不可宣稱已處置");
} else {
  console.log(`  那顆是 <${R.logoTag}>（站方 logo 連結）`);
  console.log(`  innerText（只含真的算繪出來的文字）= ${JSON.stringify(R.logoRenderedText)}`);
  console.log("  它內部的文字節點：");
  for (const n of R.logoTextNodes) {
    console.log(`    <${n.parent}> ${n.isSvgMeta ? "🔴 SVG 無障礙名稱（不算繪）" : "⚠ 可見文字"}  「${n.text}」`);
  }
  const allMeta = R.logoTextNodes.every((n) => n.isSvgMeta);
  console.log(allMeta && R.logoRenderedText.trim() === ""
    ? "\n  ✅ 誤報：那串「CSS Logo A purple square…」全部來自 SVG 的 <title>/<desc>，\n     是給螢幕閱讀器的無障礙名稱，畫面上不存在任何文字 ⇒ 沒有文字對比可言。\n     extract.mjs 用 textContent 取樣，所以把無障礙名稱當成可見文字了。"
    : "\n  ⚠ 有真的可見文字 ⇒ 要當成真問題處理");
}
ws.close();
process.exit(0);
