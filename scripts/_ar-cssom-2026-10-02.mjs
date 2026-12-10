#!/usr/bin/env node
/* 2026-10-02 為什麼 CSSOM 走訪數到 0 條？
 * 🔴 不猜 —— 印出 styleSheets 的實際結構。
 * 假設：@import 進來的 sheet 要透過 CSSImportRule.styleSheet 再往下走，
 *       我的 walk() 只看 r.cssRules，而 CSSImportRule 沒有那個屬性。
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUNDLE = path.join(ROOT, "bundles", "agent-reel");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9328, HTTP = 8732;
const PROFILE = `/tmp/ar-cssom-${Date.now()}`;

const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  try {
    const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
    const fp = path.join(BUNDLE, rel);
    if (!fp.startsWith(BUNDLE)) { res.writeHead(403).end(); return; }
    /* 🔴 先讀檔再送 header —— 反過來的話 readFile 失敗時
       catch 裡的 writeHead 會撞 ERR_HTTP_HEADERS_SENT（第一版就踩了）。 */
    const body = await readFile(fp);
    res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream" });
    res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(HTTP, "127.0.0.1", r));

const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--disable-extensions", "about:blank"], { stdio: "ignore" });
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
await send("Page.navigate", { url: `http://127.0.0.1:${HTTP}/examples/ui-kit.html` }, sessionId);
await new Promise((r) => setTimeout(r, 2000));

const out = (await send("Runtime.evaluate", {
  expression: `(() => {
    const sheets = [...document.styleSheets].map(s => {
      let n = null, err = null;
      try { n = s.cssRules.length; } catch (e) { err = e.name; }
      return { href: (s.href || '(inline)').split('/').slice(-2).join('/'), rules: n, err };
    });
    /* 頂層規則的型別分布 */
    const types = {};
    for (const s of document.styleSheets) {
      try { for (const r of s.cssRules) {
        const k = r.constructor.name;
        types[k] = (types[k] || 0) + 1;
      } } catch {}
    }
    /* 🔴 正確的遞迴：CSSImportRule 要走 .styleSheet.cssRules */
    let total = 0, scrollState = 0, supportsRules = 0, mechInSupports = 0, mechBare = 0;
    const bareList = [];
    const MECH = /::scroll-button|scroll-marker-group|anchor-name\\s*:|position-anchor|interpolate-size|::details-content|container-type\\s*:\\s*scroll-state|scroll-target-group/;
    const walk = (rules, underSupports) => {
      for (const r of rules) {
        total++;
        const cn = r.constructor.name;
        if (cn === 'CSSSupportsRule') supportsRules++;
        if (cn === 'CSSContainerRule' && /scroll-state\\(/.test(r.conditionText || '')) scrollState++;
        if (r.style && r.cssText && MECH.test(r.cssText)) {
          if (underSupports) mechInSupports++; else { mechBare++; bareList.push(r.cssText.slice(0, 110)); }
        }
        const nested = r.cssRules || (r.styleSheet && r.styleSheet.cssRules);
        if (nested) walk(nested, underSupports || cn === 'CSSSupportsRule');
      }
    };
    for (const s of document.styleSheets) { try { walk(s.cssRules, false); } catch {} }
    return { sheets, types, total, scrollState, supportsRules, mechInSupports, mechBare, bareList };
  })()`,
  returnByValue: true
}, sessionId)).result.value;

console.log("styleSheets：");
for (const s of out.sheets) console.log(`  ${s.href.padEnd(32)} rules=${s.rules} ${s.err || ""}`);
console.log("\n頂層規則型別：", JSON.stringify(out.types));
console.log("\n遞迴（含 CSSImportRule.styleSheet）：");
console.log(`  總規則數            ${out.total}`);
console.log(`  @supports 區塊      ${out.supportsRules}`);
console.log(`  scroll-state 查詢   ${out.scrollState}`);
console.log(`  機制宣告在 @supports 內 ${out.mechInSupports}`);
console.log(`  機制宣告裸露         ${out.mechBare}`);
for (const b of out.bareList || []) console.log(`      ${b}`);
console.log("\n結論：");
if (out.sheets.some(s => s.href.includes("styles.css") && s.rules !== null)) {
  console.log("  ✅ CSSOM 讀得到 —— 原本數到 0 是我的 walk() 沒有走 CSSImportRule.styleSheet");
} else {
  console.log("  ⚠ 連頂層都讀不到，要查別的原因");
}
cleanup();
