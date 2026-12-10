#!/usr/bin/env node
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
/* CDP 外殼沿用 _lm-origin-2026-10-22.mjs（含 exit handler，見 scripts/LESSONS §十三）；說明見下方檔頭 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-ptforced-${Date.now()}`;
    this.proc = spawn(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox",
      `--remote-debugging-port=${this.port}`, `--user-data-dir=${this.profile}`,
      "--no-first-run", "--disable-extensions", "--disable-sync",
      "--disable-background-networking", "--mute-audio",
      /* （gutter-hold 那支在這裡關 OverlayScrollbar；本維度不量捲軸寬度，所以不需要） */
      
      "--window-size=1440,900", "about:blank",
    ], { stdio: "ignore", detached: true });
    this.#hook();
    const t0 = Date.now(); let ver;
    while (Date.now() - t0 < 25000) {
      try { const r = await fetch(`http://127.0.0.1:${this.port}/json/version`); if (r.ok) { ver = await r.json(); break; } } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error("Chrome CDP 啟動逾時");
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = () => rej(new Error("CDP 連線失敗")); });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(m.method + ": " + JSON.stringify(m.error))) : res(m.result);
      }
    };
    return ver.Browser;
  }
  #hook() {
    if (this.hooked) return; this.hooked = true;
    this.onExit = () => this.close();
    this.onSignal = (s) => { this.close(); process.exit(s === "SIGINT" ? 130 : 143); };
    process.on("exit", this.onExit);
    for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, this.onSignal);
  }
  #unhook() {
    try {
      process.off("exit", this.onExit);
      for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.off(s, this.onSignal);
    } catch {}
  }
  send(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const msg = { id: ++this.id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(msg.id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(() => { if (this.pending.has(msg.id)) { this.pending.delete(msg.id); rej(new Error(`${method} 逾時`)); } }, 60000);
    });
  }
  async newPage() {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    this.sid = sessionId;
    for (const d of ["Page.enable", "Runtime.enable", "DOM.enable", "CSS.enable"])
      await this.send(d, {}, sessionId);
    await this.send("Log.enable", {}, sessionId).catch(() => {});
    return sessionId;
  }
  s(m, p = {}) { return this.send(m, p, this.sid); }
  async evaluate(expression) {
    const r = await this.s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "eval 失敗");
    return r.result.value;
  }
  close() {
    if (this.closed) return; this.closed = true;
    try { this.ws?.close(); } catch {}
    try { process.kill(-this.proc.pid, "SIGKILL"); } catch { try { this.proc?.kill("SIGKILL"); } catch {} }
    if (this.profile?.startsWith("/tmp/")) { try { rmSync(this.profile, { recursive: true, force: true }); } catch {} }
    this.#unhook();
  }
}



/* 2026-10-24 paper-trail forced-colors 另量（verify-forced-colors 子字串誤判第五站）
 * 本站兩個新形狀：
 *   ① span.pt-btn__icon 命中 [class*="btn"]（按鈕那條也有子字串問題，之前四站只在卡片那條）
 *   ② div.pt-cards（卡片「容器」）命中 [class*="card"] —— 🔴 KNOWN-ISSUES 10-16 建議的「只留最外層」
 *      在這裡會把**容器**選成根，而容器本來就沒有框 ⇒ 那個修法會誤報。
 * 這支用精確的元件選擇器量（.pt-card／.pt-btn／.pt-accordion__toggle／.pt-linkbtn），
 * 並植入一個 bug（.pt-card border:0）證明有鑑別力。
 * 用法：node scripts/_pt-forced-2026-10-24.mjs */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const B = join(dirname(fileURLToPath(import.meta.url)), "../bundles/paper-trail");
const MEASURE = (plant) => `(() => {
  ${plant ? "const s = document.createElement('style'); s.textContent = '@media (forced-colors: active){ .pt-card{ border: 0 !important } }'; document.head.append(s);" : ""}
  const vis = el => { const b = el.getBoundingClientRect(); return b.width > 4 && b.height > 4 && getComputedStyle(el).display !== 'none'; };
  const edge = el => { const cs = getComputedStyle(el); return ['Top','Left'].some(k => parseFloat(cs['border'+k+'Width']) > 0 && cs['border'+k+'Style'] !== 'none'); };
  const pick = s => [...document.querySelectorAll(s)].filter(vis);
  const cards = pick('.pt-card'), btns = pick('.pt-btn, .pt-accordion__toggle, .pt-linkbtn');
  return { forced: matchMedia('(forced-colors: active)').matches, cards: cards.length, cardsNoEdge: cards.filter(e => !edge(e)).length,
           btns: btns.length, btnsNoEdge: btns.filter(e => !edge(e)).map(e => e.className) };
})()`;
let bad = 0;
const cdp = new CDP();
try {
  await cdp.launch(); await cdp.newPage();
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
  for (const ex of ["home", "content"]) {
    await cdp.s("Page.navigate", { url: "file://" + join(B, `examples/${ex}.html`) }); await sleep(1200);
    const r = await cdp.evaluate(MEASURE(false));
    const ok = r.forced && r.cardsNoEdge === 0 && r.btns > 0 && r.btnsNoEdge.length === 0;
    if (!ok) bad++;
    console.log(`${ok ? "✅" : "🔴"} ${ex}：forced=${r.forced} 卡片 ${r.cards}（沒邊界 ${r.cardsNoEdge}）按鈕 ${r.btns}（沒邊界 ${JSON.stringify(r.btnsNoEdge)}）`);
  }
  /* 🔴 負向控制：植入 .pt-card border:0 ⇒ home 必須報沒邊界 */
  await cdp.s("Page.navigate", { url: "file://" + join(B, "examples/home.html") }); await sleep(1200);
  const n = await cdp.evaluate(MEASURE(true));
  const caught = n.cardsNoEdge === n.cards && n.cards > 0;
  if (!caught) bad++;
  console.log(`${caught ? "✅" : "🔴"} 負向控制（卡片 border:0）：沒邊界 ${n.cardsNoEdge}/${n.cards}`);
} finally { cdp.close(); }
process.exit(bad ? 1 : 0);
