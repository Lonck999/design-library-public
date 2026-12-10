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
    this.profile = `/tmp/dl-csclaims-${Date.now()}`;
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

/* ══════════════════════════════════════════════════════════════════════
 * 2026-10-26 clamp-shelf 主張實測（overflow-truncated 第 1 份）
 *
 * 每條主張都在 bundle 自己的兩張例頁、三個寬度（1280／768／390）量；
 * 主張要成立的條件寫在斷言裡，失敗時的可能原因寫在 detail。
 *
 * 負向控制：NEG=<名字> 會在載入後注入一段 CSS／JS 把某個機制拆掉，
 *   對應的斷言必須轉紅（_cs-negctl-2026-10-26.sh 逐一跑）。
 *
 * 用法：node scripts/_cs-claims-2026-10-26.mjs     NEG=minw node …
 * ══════════════════════════════════════════════════════════════════════ */
import { pathToFileURL } from "node:url";
import path from "node:path";
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}
const ROOT = path.resolve(new URL(".", import.meta.url).pathname, "..", "bundles", "clamp-shelf", "examples");
const url = (f) => pathToFileURL(path.join(ROOT, f)).href;

const NEG = process.env.NEG || "";
const NEG_CSS = {
  minw:     ".cs-icard__body, .cs-task__body, .cs-card, .app__main { min-inline-size: auto !important; }",
  nowrap:   ".cs-ellipsis { white-space: normal !important; }",
  clamp:    ".cs-clamp { -webkit-line-clamp: unset !important; line-clamp: none !important; }",
  reserve:  ".cs-clamp--reserve { min-block-size: 0 !important; }",
  anywhere: ".cs-breakable { overflow-wrap: normal !important; }",
  print:    "@media print { .cs-clamp { -webkit-line-clamp: var(--lines,2) !important; display: -webkit-box !important; } }",
  token:    ".cs-card--feature .cs-card__body { --lines: 2 !important; }",
}[NEG] || "";
const NEG_JS = {
  title: "window.ClampShelf.measure = function(){ return {clamped:0, ellipsed:0}; }; document.querySelectorAll('[title]').forEach(e => e.removeAttribute('title'));",
}[NEG] || "";

async function load(file, w) {
  await cdp.s("Emulation.setEmulatedMedia", { media: "" });
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
  /* 🔴 mobile:true 時 layout viewport 會被溢出的內容撐大（390 → 1228），innerWidth 跟著變 ⇒「沒有水平捲動」假綠。
     改 mobile:false，並且比的是要求的寬度 w，不是 innerWidth */
  await cdp.s("Page.navigate", { url: url(file) });
  await sleep(900);
  if (NEG_CSS) await cdp.evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(NEG_CSS)}; document.head.appendChild(s); return 1; })()`);
  if (NEG_JS) await cdp.evaluate(`(() => { ${NEG_JS}; return 1; })()`);
  /* 改了 CSS 後重量一次（模擬 ResizeObserver 會做的事）；title 負向控制例外 */
  if (NEG !== "title") await cdp.evaluate(`(window.ClampShelf && window.ClampShelf.measure(document), 1)`);
  await sleep(200);
}

const M = `(() => {
  const r = (e) => e.getBoundingClientRect();
  const lh = (e) => parseFloat(getComputedStyle(e).lineHeight);
  const ov = document.documentElement.scrollWidth > __W__ + 1;
  const ell = [...document.querySelectorAll('.cs-ellipsis')].map(e => ({ t: e.textContent.trim().slice(0, 24), len: e.textContent.trim().length,
    cut: e.scrollWidth > e.clientWidth + 1, oneLine: r(e).height <= lh(e) * 1.5, title: e.getAttribute('title'), right: Math.round(r(e).right),
    parentRight: Math.round(r(e.parentElement).right), cardRight: Math.round(r(e.closest('.cs-icard, .cs-card, .cs-task, .cs-menu') || e.parentElement).right) }));
  const clamp = [...document.querySelectorAll('.cs-clamp')].map(e => { const L = lh(e); return { t: e.textContent.trim().slice(0, 24), lines: Number(getComputedStyle(e).webkitLineClamp) || null,
    rows: Math.round(e.clientHeight / L), cut: e.scrollHeight > e.clientHeight + 1, h: Math.round(r(e).height), L,
    role: (e.closest('.cs-card') || {}).className || e.className, dataClamped: e.getAttribute('data-clamped'), domLen: e.textContent.length, full: e.textContent.trim() }; });
  const brk = [...document.querySelectorAll('.cs-breakable')].map(e => ({ right: Math.round(r(e).right), boxRight: Math.round(r(e.closest('.cs-ref')).right), sw: e.scrollWidth, cw: e.clientWidth, text: e.textContent.trim() }));
  const tasks = [...document.querySelectorAll('.cs-task')].map(t => { const d = t.querySelector('.cs-task__date'); return d ? { dateW: Math.round(r(d).width), dateCut: d.scrollWidth > d.clientWidth + 1, right: Math.round(r(d).right), rowRight: Math.round(r(t).right) } : null; }).filter(Boolean);
  const counts = [...document.querySelectorAll('.cs-menu__count')].map(c => ({ cut: c.scrollWidth > c.clientWidth + 1, right: Math.round(r(c).right), aRight: Math.round(r(c.parentElement).right) }));
  /* 同一列卡片等高：以 offsetTop 分列 */
  const rows = {}; document.querySelectorAll('.cs-grid').forEach((g, gi) => g.querySelectorAll(':scope > .cs-card').forEach(c => { const k = gi + ':' + Math.round(r(c).top); (rows[k] = rows[k] || []).push(Math.round(r(c).height)); }));
  return { ov, vw: innerWidth, docW: document.documentElement.scrollWidth, ell, clamp, brk, tasks, counts, rows };
})()`;

const cdp = new CDP();
const out = {};
try {
  console.log(`瀏覽器: ${await cdp.launch()}${NEG ? "   NEG=" + NEG : ""}\n`);
  await cdp.newPage();
  for (const f of ["home.html", "app.html"]) for (const w of [1280, 768, 390]) { await load(f, w); out[`${f}@${w}`] = await cdp.evaluate(M.replace('__W__', String(w))); }
  const all = Object.entries(out);

  console.log("═══ ① 單行省略");
  const ells = all.flatMap(([k, v]) => v.ell.map(e => ({ k, ...e })));
  check("每頁每寬都沒有水平捲動（沒有任何東西撐破版面）", all.every(([, v]) => !v.ov), all.filter(([, v]) => v.ov).map(([k, v]) => k + " doc " + v.docW).join(",") || "全部 0");
  check("量測器自檢：innerWidth 等於要求的寬度（viewport 沒被內容撐大）", all.every(([k, v]) => String(v.vw) === k.split("@")[1]), all.map(([k, v]) => k.split("@")[1] + "→" + v.vw).join(","));
  check("長字串真的被截（len ≥ 40 的 .cs-ellipsis 在 390 寬全部 cut）", ells.filter(e => e.k.endsWith("@390") && e.len >= 40).every(e => e.cut) && ells.filter(e => e.k.endsWith("@390") && e.len >= 40).length >= 6,
    `${ells.filter(e => e.k.endsWith("@390") && e.len >= 40 && e.cut).length}/${ells.filter(e => e.k.endsWith("@390") && e.len >= 40).length}`);
  /* 初版只檢查「被截的」—— 拿掉 nowrap 後字會換行、沒有一個被截 ⇒ 這條空真綠（負向控制 nowrap 抓到）。改成全部 .cs-ellipsis */
  check("所有 .cs-ellipsis 都是一行（nowrap 生效，長字串不會換行）", ells.length >= 30 && ells.every(e => e.oneLine), ells.filter(e => !e.oneLine).map(e => e.k + " " + e.t).slice(0, 3).join("｜") || `${ells.length} 個全部一行`);
  check("短字串不被截（len ≤ 12 在 1280 寬全部沒 cut）", ells.filter(e => e.k.endsWith("@1280") && e.len <= 12).every(e => !e.cut), ells.filter(e => e.k.endsWith("@1280") && e.len <= 12 && e.cut).map(e => e.t).join(",") || "全部沒截");
  check("省略號不越出自己的卡片／列（right ≤ 容器 right）", ells.every(e => e.right <= e.cardRight + 1), ells.filter(e => e.right > e.cardRight + 1).map(e => `${e.k} ${e.t} ${e.right}>${e.cardRight}`).slice(0, 3).join("｜") || "全部在內");
  check("被截的才有 title（全文），沒截的沒有", ells.filter(e => e.cut).every(e => e.title && e.title.length === e.len) && ells.filter(e => !e.cut).every(e => !e.title),
    `被截有 title ${ells.filter(e => e.cut && e.title).length}/${ells.filter(e => e.cut).length}；沒截卻有 title ${ells.filter(e => !e.cut && e.title).length}`);

  console.log("═══ ① 三段搶寬（app 任務列／選單）");
  const tasks = all.filter(([k]) => k.startsWith("app")).flatMap(([k, v]) => v.tasks.map(t => ({ k, ...t })));
  check("日期不讓步：每個寬度都完整、不被截、在列內", tasks.length >= 9 && tasks.every(t => !t.dateCut && t.right <= t.rowRight + 1), `${tasks.filter(t => !t.dateCut).length}/${tasks.length}`);
  const counts = all.filter(([k]) => k.startsWith("app")).flatMap(([k, v]) => v.counts.map(c => ({ k, ...c })));
  check("選單數字不讓步（131 這種三位數也完整）", counts.length >= 8 && counts.every(c => !c.cut && c.right <= c.aRight + 1), `${counts.filter(c => !c.cut).length}/${counts.length}`);

  console.log("═══ ② 多行截斷");
  const cl = all.flatMap(([k, v]) => v.clamp.map(c => ({ k, ...c })));
  check("被截的元素實際行數 = 它的 line-clamp 值", cl.filter(c => c.cut).length >= 6 && cl.filter(c => c.cut).every(c => c.rows === c.lines), cl.filter(c => c.cut && c.rows !== c.lines).map(c => `${c.k} ${c.t} ${c.rows}≠${c.lines}`).slice(0, 3).join("｜") || `${cl.filter(c => c.cut).length} 個全對`);
  const role = (c) => /--feature/.test(c.role) ? 4 : /--summary/.test(c.role) ? 3 : /--blurb/.test(c.role) ? 2 : /cs-excerpt/.test(c.role) ? 5 : null;
  check("行數由內容角色決定：blurb 2／summary 3／feature 4／excerpt 5", cl.every(c => c.lines === role(c)), cl.filter(c => c.lines !== role(c)).map(c => `${c.t} ${c.lines}≠${role(c)}`).slice(0, 3).join("｜") || "全對");
  /* 初版寫「domLen > 120」—— 門檻是我隨手挑的，118 字的 blurb 卡就紅了（它本來就是全文）。
     改成直接對照 HTML 原始檔：DOM 裡的每段 .cs-clamp 文字必須跟原始檔逐字相同 */
  const fsx = await import("node:fs");
  const srcTexts = ["home.html", "app.html"].flatMap(f => [...fsx.readFileSync(path.join(ROOT, f), "utf8").matchAll(/<p class="[^"]*cs-clamp[^"]*"[^>]*>([\s\S]*?)<\/p>/g)].map(m => m[1].replace(/&amp;/g, "&").trim()));
  const domFull = cl.filter(c => c.cut).map(c => c.full);
  check("全文留在 DOM（被截元素的 textContent 與 HTML 原始檔逐字相同）", domFull.length >= 6 && domFull.every(t => srcTexts.includes(t)), `${domFull.filter(t => srcTexts.includes(t)).length}/${domFull.length}（原始檔 ${srcTexts.length} 段）`);
  check("data-clamped 跟實際一致（JS 量的就是 CSS 截的）", cl.every(c => (c.dataClamped === "true") === c.cut), cl.filter(c => (c.dataClamped === "true") !== c.cut).map(c => c.k + " " + c.t).slice(0, 3).join("｜") || "全部一致");
  const rowsBad = all.flatMap(([k, v]) => Object.values(v.rows).filter(h => h.length > 1 && Math.max(...h) - Math.min(...h) > 1).map(h => k + " " + h.join("/")));
  /* ⚠ 負向控制 reserve 證明：同列等高來自 grid 的 align-items: stretch，不是 min-block-size 預留。
     預留管的是下一條（單欄時每列只有一張卡，沒有 stretch 可依靠）。 */
  check("同一列卡片等高（grid stretch）", rowsBad.length === 0 && all.some(([, v]) => Object.values(v.rows).some(h => h.length > 1)), rowsBad.slice(0, 3).join("｜") || "全部等高");
  const short = cl.filter(c => !c.cut && c.lines && /--reserve|cs-card/.test(c.role));
  check("沒被截的短內容也佔滿 N 行高（min-block-size: N × 1lh）", short.length >= 3 && short.every(c => c.rows >= c.lines), short.filter(c => c.rows < c.lines).map(c => `${c.k} ${c.t} ${c.rows}<${c.lines}`).slice(0, 3).join("｜") || `${short.length} 個`);

  console.log("═══ ② 展開");
  await load("app.html", 1280);
  const ex = await cdp.evaluate(`(async () => { const p = document.getElementById('cs-ex-1'), b = document.querySelector('[aria-controls="cs-ex-1"]');
    const vis = (e) => getComputedStyle(e).display !== 'none'; const h0 = p.clientHeight, cut0 = p.scrollHeight > p.clientHeight + 1, btn0 = vis(b);
    b.click(); await new Promise(r => setTimeout(r, 100)); const h1 = p.clientHeight, cut1 = p.scrollHeight > p.clientHeight + 1, exp1 = b.getAttribute('aria-expanded'), btn1 = vis(b), txt1 = b.textContent;
    b.click(); await new Promise(r => setTimeout(r, 100)); const h2 = p.clientHeight, exp2 = b.getAttribute('aria-expanded');
    return { h0, cut0, btn0, h1, cut1, exp1, btn1, txt1, h2, exp2 }; })()`);
  check("被截時「展開」按鈕出現；按下全文出現、aria-expanded=true；再按收回", ex.cut0 && ex.btn0 && ex.h1 > ex.h0 && !ex.cut1 && ex.exp1 === "true" && ex.btn1 && ex.h2 === ex.h0 && ex.exp2 === "false", JSON.stringify(ex));
  await load("app.html", 1280);
  const noBtn = await cdp.evaluate(`(() => { const p = document.getElementById('cs-ex-1'); p.textContent = 'Short.'; window.ClampShelf.measure(document); const b = document.querySelector('[aria-controls="cs-ex-1"]'); return getComputedStyle(b).display; })()`);
  check("🔴 負向：內容短到沒被截時，「展開」按鈕不出現", noBtn === "none", noBtn);

  console.log("═══ ③ 斷而不截");
  const brk = all.filter(([k]) => k.startsWith("app")).flatMap(([k, v]) => v.brk.map(b => ({ k, ...b })));
  check("網址／雜湊／檔名在 390 寬也不越出框、不被截（scrollWidth = clientWidth）", brk.length === 9 && brk.every(b => b.right <= b.boxRight + 1 && b.sw <= b.cw + 1), brk.filter(b => !(b.right <= b.boxRight + 1 && b.sw <= b.cw + 1)).map(b => `${b.k} ${b.text.slice(0, 20)} sw${b.sw}>cw${b.cw}`).slice(0, 3).join("｜") || `${brk.length} 個`);
  check("而且字串完整（沒有省略號、沒有被截短）", brk.every(b => !b.text.includes("…") && b.text.length > 30), brk.map(b => b.text.length).join(","));

  console.log("═══ ④ 紙上");
  await load("home.html", 1280);
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 673, height: 950, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Emulation.setEmulatedMedia", { media: "print" }); await sleep(300);
  const pr = await cdp.evaluate(`(() => ({ clampCut: [...document.querySelectorAll('.cs-clamp')].filter(e => e.scrollHeight > e.clientHeight + 1).length,
    ellCut: [...document.querySelectorAll('.cs-ellipsis')].filter(e => e.scrollWidth > e.clientWidth + 1).length, n: document.querySelectorAll('.cs-clamp, .cs-ellipsis').length }))()`);
  check("print 下截斷全部解除（多行 0、單行 0 被截）", pr.clampCut === 0 && pr.ellCut === 0 && pr.n > 10, JSON.stringify(pr));

  console.log("═══ ⑤ 靜態紅線");
  const fs = await import("node:fs");
  const B = path.resolve(ROOT, "..");
  const js = fs.readFileSync(path.join(B, "components", "components.bundle.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  check("JS 不截字（無 .slice( / .substring( / .substr( 作用在文字上、無 '…' 字面值）", !/(textContent|innerText|text)\s*\.\s*(slice|substring|substr)\s*\(/.test(js) && !js.includes("…"), "");
  const comp = fs.readFileSync(path.join(B, "components", "components.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  check("元件層不寫行數數字（components.css 無 line-clamp 宣告、--lines 全部指向 var(--cs-lines-*)）", !/line-clamp\s*:/.test(comp) && [...comp.matchAll(/--lines\s*:\s*([^;]+)/g)].every(m => /^var\(--cs-lines-/.test(m[1].trim())), [...comp.matchAll(/--lines\s*:\s*([^;]+)/g)].map(m => m[1].trim()).join(","));
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
for (const r of results.filter(r => !r.ok)) console.log("FAIL: " + r.name);
process.exit(pass === results.length ? 0 : 1);
