#!/usr/bin/env node
import { spawn } from "node:child_process";
/* 2026-10-21 主張驗證：vacant-cell（presence-driven 第 2 份）用真瀏覽器量 bundle 自己
 *
 * 每條都量 computed ＋ 盒子，每組都有分母哨兵（G-187）與負向斷言。
 *   ① dd:empty 換外觀不藏  ② :has(ol:empty) 父層看子層  ③ :not(:empty)::before 間距跟著內容（含窄版負向）
 *   ④ 空白字元坑＋JS 紅線稽核（含植入負向）  ⑤ 雙主題  ⑥ :empty 只在 presence.css  ⑦ home.html
 *
 * 用法：node scripts/_vc-claims-2026-10-21.mjs [--bundle vacant-cell]
 * 退出碼：0 = 全部成立；1 = 有主張不成立
 */
import { readFileSync, existsSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const argv = process.argv.slice(2);
const bi = argv.indexOf("--bundle");
const SLUG = bi >= 0 && argv[bi + 1] ? argv[bi + 1] : "vacant-cell";
const BUNDLE = join(ROOT, "bundles", SLUG);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript", ".png": "image/png" };

function serve(dir) {
  return new Promise((ok) => {
    const s = createServer((req, res) => {
      const p = join(dir, decodeURIComponent(req.url.split("?")[0]));
      if (!p.startsWith(dir) || !existsSync(p)) { res.writeHead(404); return res.end("404"); }
      res.writeHead(200, { "content-type": MIME[extname(p)] || "application/octet-stream" });
      res.end(readFileSync(p));
    });
    s.listen(0, "127.0.0.1", () => ok({ port: s.address().port, close: () => s.close() }));
  });
}

/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-vcclaims-${Date.now()}`;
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


const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}

/* ⑥ 結構：:empty 只准在 presence.css */
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const emptyIn = (f) => (strip(readFileSync(join(BUNDLE, f), "utf8")).match(/:empty\b/g) || []).length;
console.log(`bundle: ${SLUG}\n\n⑥ 結構：:empty 的唯一來源`);
const pe = emptyIn("tokens/presence.css"), le = emptyIn("components/layout.css"), ce = emptyIn("components/components.css");
check("presence.css 真的有 :empty 規則（🔴 分母哨兵）", pe >= 5, `presence.css=${pe}`);
check("layout.css 與 components.css 的 :empty 是 0（註解不算）", le === 0 && ce === 0, `layout=${le} components=${ce}`);

const cdp = new CDP();
let server = null;
const vp = (w, h = 900) => cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }).then(() => sleep(300));
try {
  server = await serve(BUNDLE);
  const base = `http://127.0.0.1:${server.port}`;
  console.log(`\n瀏覽器: ${await cdp.launch()}`);
  await cdp.newPage();
  await vp(1440);
  await cdp.s("Page.navigate", { url: `${base}/examples/ui-kit.html` });
  await sleep(1500);
  check("樣式真的載入了（🔴 沒載入時下面『盒高 0』會空洞成立）",
    await cdp.evaluate(`getComputedStyle(document.querySelector('.vc-nextprev')).display === 'grid'`));

  console.log("\n① 換外觀 dd:empty");
  const npm = `(id) => [...document.querySelectorAll('#' + id + ' dd')].map(d => { const cs = getComputedStyle(d), r = d.getBoundingClientRect();
      return { empty: d.matches(':empty'), d: cs.display, w: Math.round(r.width), h: Math.round(r.height), bg: cs.backgroundColor, cursor: cs.cursor, radius: cs.borderTopLeftRadius }; })`;
  const np = await cdp.evaluate(`(() => { const m = ${npm}; return { full: m('np-full'), empty: m('np-empty'), bgAlt: getComputedStyle(document.documentElement).getPropertyValue('--zp-bg-alt').trim() }; })()`);
  const ee = np.empty.filter((x) => x.empty);
  check("分母哨兵：np-full 2 格皆非空；np-empty 2 格其中 1 空", np.full.length === 2 && np.full.every((x) => !x.empty) && np.empty.length === 2 && ee.length === 1, JSON.stringify(np));
  check("空格**沒有藏**：display≠none、寬高 >0、且與旁邊有內容那格同寬同高",
    ee[0] && ee[0].d !== "none" && ee[0].w > 0 && ee[0].h > 0 && ee[0].w === np.empty[0].w && ee[0].h === np.empty[0].h, JSON.stringify(np.empty));
  /* 🔴 第一版硬寫 #F4F4F4 而紅：headless 系統偏好深色 ⇒ 預設主題是 dark、bg-alt=#24272A。
        改成「等於當下 --zp-bg-alt 解出來的值」，主題各自的值交給 ⑤ 驗。 */
  const bgAltRgb = await cdp.evaluate(`(() => { const x = document.createElement('i'); x.style.color = getComputedStyle(document.documentElement).getPropertyValue('--zp-bg-alt'); document.body.appendChild(x); const c = getComputedStyle(x).color; x.remove(); return c; })()`);
  check("空格換外觀：背景＝當下主題的 --zp-bg-alt＋not-allowed＋圓角 8px", ee[0]?.bg === bgAltRgb && ee[0].cursor === "not-allowed" && ee[0].radius === "8px", `${JSON.stringify(ee[0])} bgAlt=${bgAltRgb}`);
  check("🔴 負向：有內容的格不可是停用外觀", np.full.every((x) => x.cursor !== "not-allowed" && x.bg === "rgba(0, 0, 0, 0)"), JSON.stringify(np.full));

  console.log("\n② 父層看子層 :has(ol:empty)");
  const toc = await cdp.evaluate(`(() => { const m = id => { const t = document.getElementById(id); return { kids: [...t.children].map(k => getComputedStyle(k).display), h: Math.round(t.getBoundingClientRect().height) }; };
    return { full: m('toc-full'), empty: m('toc-empty'), ssr: m('toc-ssr') }; })()`);
  check("分母哨兵：三個目錄都找到，子元素數 2/2/1", toc.full.kids.length === 2 && toc.empty.kids.length === 2 && toc.ssr.kids.length === 1, JSON.stringify(toc));
  check("ol 空 → 標題與 ol 全 none、盒高 0", toc.empty.kids.every((d) => d === "none") && toc.empty.h === 0, JSON.stringify(toc.empty));
  check("只有 SSR 標題（.title:last-child）→ 同樣收掉", toc.ssr.kids.every((d) => d === "none") && toc.ssr.h === 0, JSON.stringify(toc.ssr));
  check("🔴 負向：有項目的目錄必須可見（盒高 >0、無 none）", toc.full.h > 0 && toc.full.kids.every((d) => d !== "none"), JSON.stringify(toc.full));

  console.log("\n③ 間距跟著內容 .tags:not(:empty)::before");
  const tagsM = `(() => [...document.querySelectorAll('#posts-demo .vc-tags')].map(t => { const cs = getComputedStyle(t), b = getComputedStyle(t, '::before');
      return { empty: t.matches(':empty'), d: cs.display, w: Math.round(t.getBoundingClientRect().width), mr: b.marginRight, bb: b.borderBottomStyle }; }))()`;
  const tw = await cdp.evaluate(tagsM);
  const twe = tw.filter((x) => x.empty), twf = tw.filter((x) => !x.empty);
  check("分母哨兵：3 列、1 空 2 非空", tw.length === 3 && twe.length === 1 && twf.length === 2, JSON.stringify(tw));
  check("寬版：空槽不藏（display≠none、寬 >0）且點線仍在", twe.every((x) => x.d !== "none" && x.w > 0 && x.bb === "dotted"), JSON.stringify(twe));
  /* 🔴 第一版斷言 8px 而紅：0.5em 跟著 li 字級（18.4px）⇒ 9.2px，原站同理量到 9.5～10px。
        改成「＝ 0.5 × 該元素 font-size」。 */
  const fs = await cdp.evaluate(`[...document.querySelectorAll('#posts-demo .vc-tags')].map(t => parseFloat(getComputedStyle(t).fontSize))`);
  const want = fs.map((f) => `${+(f * 0.5).toFixed(3)}px`);
  check("🔴 間距跟著內容：空槽 margin-right 0、有標籤的 ＝ 0.5em（非 0）",
    twe.every((x) => x.mr === "0px") && tw.every((x, i) => x.empty || (x.mr === want[i] && x.mr !== "0px")), `empty=${twe.map((x) => x.mr)} full=${twf.map((x) => x.mr)} want=${want}`);
  await vp(390, 844);
  const tn = await cdp.evaluate(tagsM);
  check("🔴 負向：窄版（390）空槽 display:none，有標籤的不是", tn.filter((x) => x.empty).every((x) => x.d === "none") && tn.filter((x) => !x.empty).every((x) => x.d !== "none"), JSON.stringify(tn));
  await vp(1440);

  console.log("\n④ 空白字元坑");
  const ws = await cdp.evaluate(`(() => { const g = id => document.querySelectorAll('#' + id + ' dd')[1];
    return { bad: VacantCell.auditWhitespaceSlots(document.getElementById('ws-bad')).length, good: VacantCell.auditWhitespaceSlots(document.getElementById('ws-good')).length,
      badCursor: getComputedStyle(g('ws-bad')).cursor, goodCursor: getComputedStyle(g('ws-good')).cursor, report: document.getElementById('ws-report').textContent }; })()`);
  check("坑真的存在：帶換行的空格失去停用外觀、真空的有", ws.badCursor !== "not-allowed" && ws.goodCursor === "not-allowed", JSON.stringify(ws));
  check("稽核抓到 ws-bad 的 1 個；🔴 負向：ws-good 必須是 0", ws.bad === 1 && ws.good === 0, JSON.stringify(ws));
  const js = readFileSync(join(BUNDLE, "components/components.bundle.js"), "utf8");
  const jsCode = js.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "$1");
  const live = await cdp.evaluate(`(() => { try { return VacantCell.assertNoJsPresenceHacks(${JSON.stringify(jsCode)}); } catch (e) { return String(e.message); } })()`);
  check("bundle JS 自己沒有用 JS 判斷空值", live === true, String(live));
  const planted = await cdp.evaluate(`(() => { try { VacantCell.assertNoJsPresenceHacks(${JSON.stringify(jsCode + "\nel.hidden = !txt;\n")}); return 'NOT-THROWN'; } catch (e) { return 'thrown'; } })()`);
  check("🔴 負向：植入 `el.hidden = !txt` 稽核器必須 throw", planted === "thrown", planted);

  console.log("\n⑤ 雙主題");
  const th = await cdp.evaluate(`(() => { const r = document.documentElement; const o = {};
    for (const t of ['light', 'dark']) { r.setAttribute('data-theme', t); const d = document.querySelectorAll('#np-empty dd')[1];
      o[t] = { bg: getComputedStyle(r).backgroundColor, vacant: getComputedStyle(d).backgroundColor, cursor: getComputedStyle(d).cursor }; }
    r.removeAttribute('data-theme'); return o; })()`);
  check("light 底 #FFF／空格 #F4F4F4；dark 底 #1D1D1D／空格 #24272A（原站實測值）",
    th.light.bg === "rgb(255, 255, 255)" && th.light.vacant === "rgb(244, 244, 244)" && th.dark.bg === "rgb(29, 29, 29)" && th.dark.vacant === "rgb(36, 39, 42)", JSON.stringify(th));
  check("🔴 負向：兩個主題下空格都不可等於頁面底（否則停用外觀看不見）", th.light.vacant !== th.light.bg && th.dark.vacant !== th.dark.bg, JSON.stringify(th));

  console.log("\n⑦ 首頁（home.html）");
  await cdp.s("Page.navigate", { url: `${base}/examples/home.html` });
  await sleep(1200);
  const hm = await cdp.evaluate(`(() => { const toc = document.getElementById('toc'); const d = document.querySelectorAll('#np dd');
    return { tocH: Math.round(toc.getBoundingClientRect().height), tocOlEmpty: toc.querySelector('ol').matches(':empty'),
      vacant: getComputedStyle(d[1]).cursor, vacantEmpty: d[1].matches(':empty'),
      tagsEmpty: [...document.querySelectorAll('#posts .vc-tags')].filter(t => t.matches(':empty')).length,
      ws: VacantCell.auditWhitespaceSlots().length }; })()`);
  check("buildToc 收不到標題 → ol 空 → 目錄盒高 0；Newer 格停用；2 個空標籤槽；全頁零空白槽",
    hm.tocOlEmpty && hm.tocH === 0 && hm.vacantEmpty && hm.vacant === "not-allowed" && hm.tagsEmpty === 2 && hm.ws === 0, JSON.stringify(hm));
} catch (e) {
  console.error("💥 " + (e.stack || e));
  results.push({ name: "腳本執行", ok: false, detail: String(e) });
} finally {
  cdp.close();
  server?.close();
}
const bad = results.filter((x) => !x.ok);
console.log(`\n${results.length - bad.length}/${results.length} 成立`);
process.exit(bad.length ? 1 : 0);
