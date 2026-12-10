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
    this.profile = `/tmp/dl-hcshoot-${Date.now()}`;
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


/* 2026-10-25 hard-copy 預覽：螢幕（1280，淺色＋深色）／紙上（print media、673px 版心）＋ 真 PDF（A4）。
 * 🔴 截圖高度量 body 子元素實際底邊（_bd-shoot 的教訓：scrollHeight ≥ viewport 高 ⇒ 底部留白）。
 * 🔴 深色那張是「紙上不受主題影響」的對照：article-night.png（螢幕深色）vs article-print.png（同一份 DOM 紙上）。 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const B = join(dirname(fileURLToPath(import.meta.url)), "../bundles/hard-copy");
const cdp = new CDP();
try {
  await cdp.launch(); await cdp.newPage();
  for (const [name, media, w, theme] of [["preview-article.png", "", 1280, "day"], ["preview-article-night.png", "", 1280, "night"], ["preview-article-print.png", "print", 673, "night"]]) {
    await cdp.s("Emulation.setEmulatedMedia", { media: "" });
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Page.navigate", { url: "file://" + join(B, "examples/article.html") });
    await sleep(1200);
    await cdp.evaluate(`localStorage.clear(); HardCopy.setTheme(document, ${JSON.stringify(theme)}); 1`);
    await cdp.s("Emulation.setEmulatedMedia", { media });
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
    await sleep(400);
    const docH = await cdp.evaluate("Math.ceil(Math.max(...[...document.body.querySelectorAll('.hc-page > *')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect().bottom + window.scrollY)) + 24)");
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: docH, deviceScaleFactor: 1, mobile: false });
    await sleep(300);
    const { data } = await cdp.s("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: docH, scale: 1 }, captureBeyondViewport: true });
    writeFileSync(join(B, "assets", name), Buffer.from(data, "base64"));
    console.log(`✔ ${name}（${w}×${docH}，theme=${theme}）`);
    if (media === "print") {
      const pdf = await cdp.s("Page.printToPDF", { paperWidth: 8.27, paperHeight: 11.69, preferCSSPageSize: true, printBackground: false });
      writeFileSync(join(B, "assets", "article.pdf"), Buffer.from(pdf.data, "base64"));
      console.log("✔ article.pdf（深色主題下列印）");
    }
  }
} finally { cdp.close(); }
