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
    this.profile = `/tmp/dl-vgorigin-${Date.now()}`;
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
 * 2026-10-24 原站實測：vic.gov.au（Ripple）的 @media print 真的把互動 UI 變成紙上等價物嗎？
 * （print-adaptive 第 1 份）
 *
 * 🔴 為什麼要這支（G-7／G-121）：styles.css 只證明 @media print 裡**寫了**規則。
 *    「寫了」≠「在真實頁面上有作用」——選擇器可能對不到 DOM、可能被更高特異度蓋掉。
 *    所以在真瀏覽器裡用 Emulation.setEmulatedMedia({media:'print'}) 同一頁量兩次（screen／print）。
 *
 * 兩頁（首頁沒有摺疊與表格，所以選內頁；_tmp-vic-pages.py 預先數過 class）：
 *   A /school-term-dates-and-holidays-victoria   摺疊 expandable 30、表格 5、screen-only 23
 *   B /annual-reports                             文件連結 document 20、print-only 1
 *
 * 量：
 *   ① 摺疊：screen 下收起（高 0／hidden）的內容，print 下全部展開
 *   ② 表格捲動容器：print 下 overflow-x 不再是 auto/scroll（不然紙上被切掉）
 *   ③ 連結印網址：.rpl-text-link／.rpl-document__link／a.rpl-button 的 ::after 在 print 下含網址
 *      錨點（href="#…"）不印 —— 排除點在元件（in-page-navigation）不在選擇器
 *   ④ screen-only 在 print 下全部消失；print-only 在 screen 下消失、print 下出現
 *   ⑤ 頁面「長度」：print 下文件高（展開後必然變長）
 *   🔴 負向：同一組量測在 screen 下必須「不成立」，否則量到的是預設樣式不是列印規則
 *
 * 用法：node scripts/_vg-origin-2026-10-24.mjs   輸出 captures/vic-gov/print-origin.json
 * ══════════════════════════════════════════════════════════════════════ */

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}
const note = (s) => console.log(`       ⚠ 觀察（不斷言）：${s}`);

const MEASURE = `(() => {
  const vis = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0 && r.width > 0; };
  const after = (e) => getComputedStyle(e, '::after').content;
  const pick = (s) => [...document.querySelectorAll(s)];
  /* 🔴 第一版把 screen-only 祖先底下的摺疊也算進去（垂直導覽 17 個 ＋ 內容評分 1 個）——
   *    那些祖先在紙上 display:none，本來就不該展開。只算「祖先沒被藏」的。 */
  const inScreenOnly = (e) => !!e.closest('.rpl-u-screen-only');
  const exp = pick('.rpl-expandable').filter(e => !inScreenOnly(e));
  const tbl = pick('.rpl-table__scroll-container');
  const links = (s) => pick(s).map(e => ({ href: e.getAttribute('href') || '', after: after(e), afterDisplay: getComputedStyle(e, '::after').display, hidden: !vis(e) }));
  const tl = links('a.rpl-text-link');
  const doc = links('.rpl-document__link');
  const btn = links('a.rpl-button');
  const so = pick('.rpl-u-screen-only'), po = pick('.rpl-u-print-only');
  /* 🔴 第一版只看 content —— 錨點連結的 ::after content 也有網址，是 display:none 把它藏掉的
   *    （原站不是用 a[href^="#"] 排除，是在元件上排除：.rpl-in-page-navigation .rpl-list__link:after{display:none}）*/
  const hasUrl = (x) => /https?:|\\/|#/.test(x.after) && x.after !== 'none' && x.after !== 'normal' && x.afterDisplay !== 'none';
  return {
    expandable: { n: exp.length, visible: exp.filter(vis).length, heights: exp.slice(0,6).map(e => Math.round(e.getBoundingClientRect().height)) },
    table: { n: tbl.length, overflowX: tbl.map(e => getComputedStyle(e).overflowX), clipped: tbl.filter(e => e.scrollWidth > e.clientWidth + 1).length },
    textLink: { n: tl.length, withUrl: tl.filter(hasUrl).length, hashLinks: tl.filter(x => x.href.startsWith('#')).length,
                hashWithAfter: tl.filter(x => x.href.startsWith('#') && hasUrl(x)).length, nonHash: tl.filter(x => !x.href.startsWith('#') && !x.hidden).length, nonHashWithUrl: tl.filter(x => !x.href.startsWith('#') && !x.hidden && hasUrl(x)).length, hashContentOnly: tl.filter(x => x.href.startsWith('#') && /#/.test(x.after)).length, sample: tl.filter(hasUrl).slice(0,2).map(x => x.after) },
    docLink: { n: doc.length, withUrl: doc.filter(hasUrl).length, sample: doc.slice(0,1).map(x => x.after) },
    button: { n: btn.length, withUrl: btn.filter(hasUrl).length },
    screenOnly: { n: so.length, visible: so.filter(vis).length },
    printOnly: { n: po.length, visible: po.filter(vis).length },
    docH: document.documentElement.scrollHeight,
    shadowCount: pick('.rpl-card, .rpl-button').filter(e => getComputedStyle(e).boxShadow !== 'none').length,
  };
})()`;

const PAGES = {
  A: "https://api.example.com/school-term-dates-and-holidays-victoria",
  B: "https://api.example.com/annual-reports",
};

const cdp = new CDP();
const out = { pages: {}, };
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  for (const [k, url] of Object.entries(PAGES)) {
    await cdp.s("Emulation.setEmulatedMedia", { media: "" });
    await cdp.s("Page.navigate", { url });
    await sleep(8000);
    const screen = await cdp.evaluate(MEASURE);
    await cdp.s("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(800);
    const print = await cdp.evaluate(MEASURE);
    await cdp.s("Emulation.setEmulatedMedia", { media: "" });
    out.pages[k] = { url, screen, print };
    console.log(`── ${k} ${url}`);
    console.log(JSON.stringify({ screen, print }).slice(0, 1400));
  }
  const A = out.pages.A, B = out.pages.B;
  console.log("\n① 摺疊");
  check("前提：A 頁有摺疊內容（≥3）", A.screen.expandable.n >= 3, `n=${A.screen.expandable.n}`);
  check("🔴 負向：screen 下有摺疊是收起的（否則量不出展開）", A.screen.expandable.visible < A.screen.expandable.n, `screen 可見 ${A.screen.expandable.visible}/${A.screen.expandable.n}`);
  check("print 下摺疊全部展開", A.print.expandable.visible === A.print.expandable.n, `print 可見 ${A.print.expandable.visible}/${A.print.expandable.n}`);
  console.log("\n② 表格捲動容器");
  check("前提：A 頁有表格捲動容器", A.screen.table.n >= 1, `n=${A.screen.table.n}`);
  check("print 下 overflow-x 不是 auto/scroll（紙上不能捲）", A.print.table.overflowX.every(v => !/auto|scroll/.test(v)), A.print.table.overflowX.join(","));
  note(`screen overflow-x = ${A.screen.table.overflowX.join(",")}；screen 被切 ${A.screen.table.clipped}、print 被切 ${A.print.table.clipped}`);
  console.log("\n③ 連結印網址");
  check("🔴 負向：screen 下 text-link 沒有 ::after 網址", A.screen.textLink.withUrl === 0, `${A.screen.textLink.withUrl}`);
  check("print 下非錨點、可見的 text-link 全部印出網址", A.print.textLink.nonHash > 0 && A.print.textLink.nonHashWithUrl === A.print.textLink.nonHash, `${A.print.textLink.nonHashWithUrl}/${A.print.textLink.nonHash}  例 ${A.print.textLink.sample.join(" ｜ ")}`);
  check("print 下錨點連結不印（紙上 #id 沒有意義）", A.print.textLink.hashLinks > 0 && A.print.textLink.hashWithAfter === 0, `錨點 ${A.print.textLink.hashLinks}、印出 ${A.print.textLink.hashWithAfter}`);
  check("🔴 錨點不印是靠 display:none 藏掉的（content 裡其實有 #id）——證明排除點在元件不在 href", A.print.textLink.hashContentOnly === A.print.textLink.hashLinks, `content 含 # 的 ${A.print.textLink.hashContentOnly}/${A.print.textLink.hashLinks}`);
  check("print 下文件連結印出網址（B 頁）", B.print.docLink.n > 0 && B.print.docLink.withUrl === B.print.docLink.n, `${B.print.docLink.withUrl}/${B.print.docLink.n}  例 ${B.print.docLink.sample.join("")}`);
  check("🔴 負向：screen 下文件連結沒有網址", B.screen.docLink.withUrl === 0, `${B.screen.docLink.withUrl}`);
  console.log("\n④ screen-only／print-only");
  check("🔴 負向：screen 下 screen-only 有可見的", A.screen.screenOnly.visible > 0, `${A.screen.screenOnly.visible}/${A.screen.screenOnly.n}`);
  check("print 下 screen-only 全部消失", A.print.screenOnly.visible === 0, `${A.print.screenOnly.visible}/${A.print.screenOnly.n}`);
  check("B 頁 print-only：screen 下不可見、print 下可見", B.print.printOnly.n > 0 && B.screen.printOnly.visible === 0 && B.print.printOnly.visible === B.print.printOnly.n, `screen ${B.screen.printOnly.visible} / print ${B.print.printOnly.visible} / n ${B.print.printOnly.n}`);
  console.log("\n⑤ 長度");
  note(`A 文件高 screen ${A.screen.docH} → print ${A.print.docH}；B ${B.screen.docH} → ${B.print.docH}`);
  note(`陰影元素 screen ${A.screen.shadowCount} → print ${A.print.shadowCount}`);
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
out.results = results;
out.measuredAt = new Date().toISOString();
writeFileSync(new URL("../captures/vic-gov/print-origin.json", import.meta.url), JSON.stringify(out, null, 2));
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
import { writeFileSync } from "node:fs";
