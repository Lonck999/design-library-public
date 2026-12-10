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
    this.profile = `/tmp/dl-ptclaims-${Date.now()}`;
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
 * 2026-10-24 bundle 主張實測：paper-trail 的紙上版本真的成立嗎？（print-adaptive 第 1 份）
 *
 * 同一頁量兩次：screen ／ print（Emulation.setEmulatedMedia）。
 * 🔴 每一條「print 下成立」都配一條「screen 下不成立」—— 否則量到的是預設樣式不是列印規則。
 * 寬度：print 量測時 viewport 設 673px（A4 210mm − 左右邊界 16mm×2 ＝ 178mm ≈ 673 CSS px），
 *       表格會不會被切掉要在紙寬下量，不是在 1280 下量。
 *
 * 用法：node scripts/_pt-claims-2026-10-24.mjs [bundle 名，預設 paper-trail]
 *       （負向控制腳本會傳入植入 bug 的副本名）
 * ══════════════════════════════════════════════════════════════════════ */
import { writeFileSync as _w } from "node:fs";
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}
const BUNDLE = process.argv[2] || "paper-trail";
const base = new URL(`../bundles/${BUNDLE}/examples/`, import.meta.url).href;

const M = `(() => {
  const vis = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0 && r.width > 0; };
  const aft = (e) => { const cs = getComputedStyle(e, '::after'); return cs.display === 'none' ? 'none' : cs.content; };
  const q = (s) => [...document.querySelectorAll(s)];
  const links = q('main a.pt-link').filter(vis).map(a => ({ href: a.getAttribute('href'), after: aft(a), inToc: !!a.closest('.pt-toc') }));
  const panels = q('.pt-accordion__panel');
  /* 🔴 不可量 <p> 本身：closed details 的內容是 content-visibility:hidden，對它呼叫
     getBoundingClientRect 會強制排版、回傳「沒畫出來」的高度（第一版 screen 量到 48）。
     改量 details 盒高 − summary 盒高 ＝ 真的佔了版面的內容高。 */
  const det = q('details.pt-disclosure').map(d => { const s = d.querySelector(':scope > summary'); const cs = getComputedStyle(d);
    return Math.round(d.getBoundingClientRect().height - s.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth)); });
  const scroll = q('.pt-table-scroll');
  const tbl = q('.pt-table');
  return {
    panelsVisible: panels.filter(vis).length, panels: panels.length,
    detailsH: det,
    scrollOverflow: scroll.map(e => getComputedStyle(e).overflowX),
    tableFits: tbl.map(t => Math.round(t.getBoundingClientRect().right) <= document.documentElement.clientWidth + 1),
    tableRight: tbl.map(t => Math.round(t.getBoundingClientRect().right)), vw: document.documentElement.clientWidth,
    links,
    docs: q('a.pt-doc').map(a => ({ href: a.getAttribute('href'), after: aft(a) })),
    btnA: q('a.pt-btn').filter(vis).map(a => ({ href: a.getAttribute('href'), after: aft(a) })),
    btnButtonVisible: q('button.pt-btn').filter(vis).length, btnButton: q('button.pt-btn').length,
    cards: q('.pt-card__title a').map(a => ({ href: a.getAttribute('href'), after: aft(a), before: getComputedStyle(a, '::before').content })),
    screenOnlyVisible: q('.pt-screen-only').filter(vis).length, screenOnly: q('.pt-screen-only').length,
    printOnlyVisible: q('.pt-print-only').filter(vis).length, printOnly: q('.pt-print-only').length,
    shadows: q('.pt-card, .pt-btn').filter(e => vis(e) && getComputedStyle(e).boxShadow !== 'none').length,
    heroBg: getComputedStyle(document.querySelector('.pt-hero')).backgroundColor,
    overflowEls: q('main *').filter(e => vis(e) && e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).length,
    bodyColor: getComputedStyle(document.body).color,
  };
})()`;

const cdp = new CDP();
const out = { bundle: BUNDLE, pages: {} };
try {
  console.log(`瀏覽器: ${await cdp.launch()}   bundle=${BUNDLE}\n`);
  await cdp.newPage();
  for (const page of ["content", "home"]) {
    await cdp.s("Emulation.setEmulatedMedia", { media: "" });
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Page.navigate", { url: base + page + ".html" });
    await sleep(1500);
    const screen = await cdp.evaluate(M);
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: 673, height: 950, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(500);
    const print = await cdp.evaluate(M);
    out.pages[page] = { screen, print };
  }
  const S = out.pages.content.screen, P = out.pages.content.print;
  const HS = out.pages.home.screen, HP = out.pages.home.print;
  const hasUrl = (x) => x.after !== "none" && /<.+>/.test(x.after);

  console.log("① 摺疊");
  check("🔴 負向：screen 下面板全部收起", S.panels >= 3 && S.panelsVisible === 0, `${S.panelsVisible}/${S.panels}`);
  check("print 下面板全部展開", P.panelsVisible === P.panels, `${P.panelsVisible}/${P.panels}`);
  console.log("②b 原生 details");
  check("🔴 負向：screen 下 closed details 內容高 0", S.detailsH.every(h => h === 0), S.detailsH.join(","));
  check("print 下 closed details 內容有高度（::details-content）", P.detailsH.length > 0 && P.detailsH.every(h => h > 0), P.detailsH.join(","));
  console.log("② 表格捲動");
  check("🔴 負向：screen 下捲動容器是 auto", S.scrollOverflow.every(v => v === "auto"), S.scrollOverflow.join(","));
  check("print 下捲動容器 visible", P.scrollOverflow.every(v => v === "visible"), P.scrollOverflow.join(","));
  check("print 下表格右緣不超出紙寬（673px）", P.tableFits.every(Boolean), `right=${P.tableRight.join(",")} vw=${P.vw}`);
  console.log("③ 連結印網址");
  const nonHash = P.links.filter(l => !l.href.startsWith("#") && !l.inToc);
  const hash = P.links.filter(l => l.href.startsWith("#") || l.inToc);
  check("🔴 負向：screen 下沒有任何連結印網址", S.links.every(l => !hasUrl(l)) && S.docs.every(l => !hasUrl(l)), `${S.links.filter(hasUrl).length}+${S.docs.filter(hasUrl).length}`);
  check("print 下正文連結全部印網址", nonHash.length >= 3 && nonHash.every(hasUrl), `${nonHash.filter(hasUrl).length}/${nonHash.length}`);
  check("print 下站內相對路徑補上網域（原站缺的）", nonHash.filter(l => l.href.startsWith("/")).every(l => l.after.includes('vic.gov.au/')), nonHash.filter(l => l.href.startsWith("/")).map(l => l.after).slice(0, 2).join(" ｜ "));
  check("print 下絕對網址不重複補網域", nonHash.filter(l => /^https?:/.test(l.href)).every(l => !l.after.includes("vic.gov.auhttp")) && nonHash.some(l => /^https?:/.test(l.href)), nonHash.filter(l => /^https?:/.test(l.href)).map(l => l.after).join(""));
  check("print 下頁內導覽（錨點）不印", hash.length >= 3 && hash.every(l => !hasUrl(l)), `${hash.filter(hasUrl).length}/${hash.length}`);
  check("print 下文件連結印網址（含網域）", P.docs.length >= 2 && P.docs.every(l => hasUrl(l) && l.after.includes("vic.gov.au/")), P.docs.map(l => l.after).slice(0, 1).join(""));
  check("print 下 <a> 按鈕印網址", P.btnA.length >= 1 && P.btnA.every(hasUrl), P.btnA.map(l => l.after).join(""));
  check("🔴 負向：screen 下 <button> 按鈕可見", HS.btnButtonVisible > 0, `${HS.btnButtonVisible}/${HS.btnButton}`);
  check("print 下 <button> 按鈕全部隱藏（沒有目的地可印）", HP.btnButtonVisible === 0 && P.btnButtonVisible === 0, `home ${HP.btnButtonVisible} / content ${P.btnButtonVisible}`);
  check("print 下卡片標題印網址、整張可點的覆蓋層移除", HP.cards.length >= 3 && HP.cards.every(c => hasUrl(c) && c.before === "none"), HP.cards.slice(0, 1).map(c => c.after + " / before=" + c.before).join(""));
  check("🔴 負向：screen 下卡片有覆蓋層、沒有網址", HS.cards.every(c => c.before !== "none" && !hasUrl(c)), HS.cards.slice(0, 1).map(c => c.before).join(""));
  check("print 下沒有任何元素超出紙寬（長網址要能斷行）", P.overflowEls === 0 && HP.overflowEls === 0, `content ${P.overflowEls} / home ${HP.overflowEls}`);
  console.log("④ screen-only／print-only");
  check("🔴 負向：screen 下 screen-only 可見、print-only 不可見", S.screenOnlyVisible > 0 && S.printOnlyVisible === 0, `screen-only ${S.screenOnlyVisible}/${S.screenOnly}、print-only ${S.printOnlyVisible}/${S.printOnly}`);
  check("print 下 screen-only 全部消失、print-only 全部出現", P.screenOnlyVisible === 0 && P.printOnlyVisible === P.printOnly && P.printOnly > 0, `screen-only ${P.screenOnlyVisible}、print-only ${P.printOnlyVisible}/${P.printOnly}`);
  console.log("⑤ 墨水");
  check("🔴 負向：screen 下 hero 有底色", S.heroBg !== "rgba(0, 0, 0, 0)", S.heroBg);
  check("print 下 hero 底色拿掉、內文純黑、無陰影", P.heroBg === "rgba(0, 0, 0, 0)" && P.bodyColor === "rgb(0, 0, 0)" && HP.shadows === 0, `${P.heroBg} / ${P.bodyColor} / shadows ${HP.shadows}`);
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
/* ⑥ 紅線：JS 不處理列印（靜態掃描；字串拼接避免自我命中，G-189 附帶二） */
import { readFileSync as _r } from "node:fs";
try {
  const js = _r(new URL(`../bundles/${BUNDLE}/components/components.bundle.js`, import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const bad = [new RegExp("on" + "beforeprint"), new RegExp("before" + "print"), new RegExp("window\\.print\\s*\\("), new RegExp("matchMedia\\([^)]*pr" + "int")].filter(re => re.test(js));
  console.log("⑥ 紅線");
  check("bundle.js 不處理列印（無 beforeprint／window.print()／matchMedia print）", bad.length === 0, bad.join(" "));
} catch (e) { results.push({ name: "讀 bundle.js", ok: false, detail: e.message }); }

if (BUNDLE === "paper-trail") _w(new URL("../systems/vic-gov/claims.json", import.meta.url), JSON.stringify({ ...out, results, measuredAt: new Date().toISOString() }, null, 2));
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
