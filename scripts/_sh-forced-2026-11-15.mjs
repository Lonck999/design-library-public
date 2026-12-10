#!/usr/bin/env node
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
/* CDP 外殼沿用 _zp-origin-2026-10-21.mjs（含 exit handler，見 scripts/LESSONS §十三）；說明見下方檔頭 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/_tmp-dl-shforced-${Date.now()}`;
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

/* 2026-11-15 sticker-halo（自 _us-forced-2026-10-22 複製，只改路徑）：forced-colors 下「卡片本體」有沒有邊界
 * 🔴 為什麼不直接用 verify-forced-colors.mjs 的結果：它的 [class*="card"] 會命中 BEM 子元素
 *    （KNOWN-ISSUES 2026-10-10 / 10-16 OPEN，本份是第三站再發）。
 *    這支用 KNOWN-ISSUES 10-16 建議的修法量「只留最外層」，並保留子元素計數當分母哨兵。
 * 用法：node scripts/_us-forced-2026-10-22.mjs */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const B = join(dirname(fileURLToPath(import.meta.url)), "../bundles/sticker-halo");
const SEL = '[class*="card"], [class*="panel"], [data-comp="card"], [data-comp="panel"]';
let bad = 0;
const cdp = new CDP();
try {
  await cdp.launch(); await cdp.newPage();
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });
  for (const ex of ["ui-kit"]) {
    await cdp.s("Page.navigate", { url: "file://" + join(B, `examples/${ex}.html`) });
    await sleep(1500);
    const r = await cdp.evaluate(`(() => {
      const SEL = ${JSON.stringify(SEL)};
      const vis = el => { const b = el.getBoundingClientRect(); return b.width > 4 && b.height > 4; };
      const all = [...document.querySelectorAll(SEL)].filter(vis);
      const roots = all.filter(el => !el.parentElement || !el.parentElement.closest(SEL));
      const edge = el => { const cs = getComputedStyle(el);
        return Math.max(parseFloat(cs.borderTopWidth)||0, parseFloat(cs.borderLeftWidth)||0) > 0 && cs.borderTopStyle !== 'none'; };
      return { forced: matchMedia('(forced-colors: active)').matches, all: all.length, roots: roots.length,
        noEdge: roots.filter(el => !edge(el)).map(el => el.className) };
    })()`);
    const ok = r.forced && r.roots > 0 && r.roots < r.all && r.noEdge.length === 0;
    if (!ok) bad++;
    console.log(`${ok ? "✅" : "🔴"} ${ex}：forced=${r.forced} 命中 ${r.all}（含子元素）→ 最外層 ${r.roots}，沒邊界 ${r.noEdge.length} ${JSON.stringify(r.noEdge)}`);
  }
} finally { cdp.close(); }
process.exit(bad ? 1 : 0);
