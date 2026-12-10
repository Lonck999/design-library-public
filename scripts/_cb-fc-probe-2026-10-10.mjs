#!/usr/bin/env node
/* 2026-10-10 查證：verify-forced-colors 的卡片選擇器在各 bundle 上抓到什麼
 *
 * 🔴 起因：chain-brake 報「8/12 個卡片／面板沒有可見邊界」，被點名的是
 *    `h3.cb-card__title` 與 `p.cb-card__body` —— **那是卡片的子元素**，
 *    不是卡片本體。而 radix-input 同一支腳本是 10/10 通過。
 *
 * ⚠️ 兩個可能，必須分清楚再動手（不可直接加 border 讓它變綠 ——
 *    那會在標題文字外圍畫一個框，是為了通過測試而扭曲設計，G-67）：
 *      ① radix-input 的子元素也被抓到，但它真的給了邊框
 *      ② radix-input 的子元素沒被抓到（尺寸 <4px、或 slice(0,12) 先被本體填滿）
 *
 * ⇒ 本支把「選擇器實際抓到哪些元素、各自有沒有邊框」逐一印出來。
 *
 * 用法：node scripts/_cb-fc-probe-2026-10-10.mjs <bundle> [...]
 */
import { spawn } from "node:child_process";
import { readFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png",
  ".svg": "image/svg+xml", ".json": "application/json",
};

function serve(dir) {
  return new Promise((ok) => {
    const s = createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split("?")[0]);
      const p = join(dir, rel);
      if (!p.startsWith(dir) || !existsSync(p)) { res.writeHead(404); return res.end("404"); }
      res.writeHead(200, { "content-type": MIME[extname(p)] || "application/octet-stream" });
      res.end(readFileSync(p));
    });
    s.listen(0, "127.0.0.1", () => ok({ port: s.address().port, close: () => s.close() }));
  });
}

class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9300 + Math.floor(Math.random() * 600);
    this.profile = `/tmp/dl-fcprobe-${Date.now()}`;
    this.proc = spawn(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox",
      `--remote-debugging-port=${this.port}`, `--user-data-dir=${this.profile}`,
      "--no-first-run", "--disable-extensions", "--window-size=1280,900", "about:blank",
    ], { stdio: "ignore", detached: true });
    this.#hook();
    const t0 = Date.now(); let ver;
    while (Date.now() - t0 < 25000) {
      try { const r = await fetch(`http://127.0.0.1:${this.port}/json/version`); if (r.ok) { ver = await r.json(); break; } } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error("Chrome 啟動逾時");
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = () => rej(new Error("WS 失敗")); });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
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
  send(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const msg = { id: ++this.id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(msg.id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(() => { if (this.pending.has(msg.id)) { this.pending.delete(msg.id); rej(new Error(method + " 逾時")); } }, 40000);
    });
  }
  async newPage() {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    this.sid = sessionId;
    await this.send("Page.enable", {}, sessionId);
    await this.send("Runtime.enable", {}, sessionId);
    return sessionId;
  }
  s(m, p = {}) { return this.send(m, p, this.sid); }
  async evaluate(expr) {
    const r = await this.s("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "eval 失敗");
    return r.result.value;
  }
  close() {
    if (this.closed) return; this.closed = true;
    try { this.ws?.close(); } catch {}
    try { process.kill(-this.proc.pid, "SIGKILL"); } catch { try { this.proc?.kill("SIGKILL"); } catch {} }
    if (this.profile?.startsWith("/tmp/")) { try { rmSync(this.profile, { recursive: true, force: true }); } catch {} }
    try {
      process.off("exit", this.onExit);
      for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.off(s, this.onSignal);
    } catch {}
  }
}

/* 與 verify-forced-colors.mjs 完全同一組選擇器與 hasEdge 判準 */
const PROBE = `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => { if (!s) return { a: 0 };
    cx.clearRect(0,0,1,1); cx.fillStyle='#000'; cx.fillStyle=s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data; return { r:d[0],g:d[1],b:d[2],a:d[3]/255 }; };
  const px = v => parseFloat(v) || 0;
  const vis = el => { const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden'; };
  const hasEdge = el => {
    for (const pe of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pe);
      if (pe && (cs.content === 'none' || !cs.content)) continue;
      const w = Math.max(px(cs.borderTopWidth), px(cs.borderLeftWidth),
                         px(cs.borderBottomWidth), px(cs.borderRightWidth));
      if (w <= 0) continue;
      const c = norm(cs.borderTopColor);
      if (c.a > 0.1) return (pe || 'self') + ' ' + w + 'px';
    }
    return null;
  };
  const all = [...document.querySelectorAll('[class*="card"], [class*="panel"], [data-comp="card"], [data-comp="panel"]')];
  const visible = all.filter(vis);
  return {
    /* 🔴 G-71：先斷言模擬真的生效，否則量到的是「沒有 forced-colors」的頁面
       —— 那會讓結論完全反過來，而輸出長得一模一樣。
       verify-forced-colors.mjs 自己就有這道檢查（它會 skip 整頁）。 */
    forcedActive: matchMedia('(forced-colors: active)').matches,
    matchedTotal: all.length,
    visibleTotal: visible.length,
    /* 🔴 verify 只取前 12 個 —— 順序（DOM 順序）決定誰進樣本 */
    first12: visible.slice(0, 12).map(el => ({
      tag: el.tagName.toLowerCase(),
      cls: String(el.className || '').trim().slice(0, 50),
      edge: hasEdge(el),
    })),
  };
})()`;

const cdp = new CDP();
try {
  await cdp.launch();
  await cdp.newPage();
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value: "active" }] });

  for (const slug of process.argv.slice(2)) {
    const dir = join(ROOT, "bundles", slug);
    const exDir = join(dir, "examples");
    if (!existsSync(exDir)) { console.log(`\n【${slug}】沒有 examples/`); continue; }
    const server = await serve(dir);
    console.log(`\n${"=".repeat(74)}\n【${slug}】`);
    for (const f of readdirSync(exDir).filter((x) => x.endsWith(".html"))) {
      await cdp.s("Page.navigate", { url: `http://127.0.0.1:${server.port}/examples/${f}` });
      await sleep(1800);
      const r = await cdp.evaluate(PROBE);
      if (!r.forcedActive) {
        console.log(`  ${f}: 🔴 forced-colors 模擬沒生效，本頁不可採信（G-71）`);
        continue;
      }
      const noEdge = r.first12.filter((x) => !x.edge);
      console.log(`  ${f}: 選擇器命中 ${r.matchedTotal} / 可見 ${r.visibleTotal} / ` +
                  `取樣前 12 中無邊界 ${noEdge.length}`);
      for (const x of r.first12) {
        console.log(`      ${x.edge ? "✅" : "🔴"} <${x.tag}> ${JSON.stringify(x.cls)}  ${x.edge || "無邊界"}`);
      }
    }
    server.close();
  }
} finally {
  cdp.close();
}
