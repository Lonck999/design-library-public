#!/usr/bin/env node
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
/* CDP 外殼沿用 _as-origin-2026-10-23.mjs（含 exit handler，見 scripts/LESSONS §十三）；說明見下方檔頭 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-csforced-${Date.now()}`;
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

/* 2026-10-31 yakumono-trim forced-colors 另量（複製自 _cs-forced-2026-10-26）：只量元件最外層（.ym-card／.ym-btn／.ym-note／.ym-input）。
 * 🔴 為什麼另量：verify-forced-colors 用 [class*="card"] 子字串 ⇒ .cs-icard__icon／__body／__name 被當成卡片
 *    （KNOWN-ISSUES 10-10／10-16 OPEN，第七站：.ym-card__title／__body）。
 * 負向控制：NEG=1 注入 .ym-card／.ym-btn／.ym-input { border:0 } ⇒ 必須轉紅。 */
import { pathToFileURL } from "node:url";
import path from "node:path";
const ROOT = path.resolve(new URL(".", import.meta.url).pathname, "..", "bundles", "yakumono-trim", "examples");
const NEG = process.env.NEG === "1";
const cdp = new CDP();
let pass = 0, total = 0;
try {
  await cdp.launch(); await cdp.newPage();
  await cdp.s("Emulation.setEmulatedMedia", { media: "", features: [{ name: "forced-colors", value: "active" }, { name: "prefers-color-scheme", value: "dark" }] });
  for (const f of ["guide.html", "notice.html", "ui-kit.html"]) {
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Page.navigate", { url: pathToFileURL(path.join(ROOT, f)).href });
    await sleep(900);
    if (NEG) await cdp.evaluate(`(() => { const s = document.createElement('style'); s.textContent = '@media (forced-colors: active) { .ym-card, .ym-btn, .ym-input { border: 0 !important; } }'; document.head.appendChild(s); return 1; })()`);
    const r = await cdp.evaluate(`(() => { const fc = matchMedia('(forced-colors: active)').matches;
      const edge = (e) => { const cs = getComputedStyle(e); return ['Top','Right','Bottom','Left'].some(s => parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none'); };
      const all = [...document.querySelectorAll('.ym-card, .ym-btn, .ym-note, .ym-input')].filter(e => getComputedStyle(e).display !== 'none');
      return { fc, n: all.length, bad: all.filter(e => !edge(e)).map(e => e.className) }; })()`);
    total++; const ok = r.fc && r.n > 0 && r.bad.length === 0; if (ok) pass++;
    console.log(`  ${ok ? "✅" : "🔴"} ${f}：forced-colors=${r.fc}，元件最外層 ${r.n - r.bad.length}/${r.n} 有邊界 ${r.bad.slice(0, 4).join(" | ")}`);
  }
} finally { cdp.close(); }
console.log(`\n${pass}/${total}${NEG ? "（NEG=1：必須 < " + total + "）" : ""}`);
process.exit(pass === total ? 0 : 1);
