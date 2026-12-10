#!/usr/bin/env node
import { spawn } from "node:child_process";
/* 2026-10-20 主張驗證：presence-slot 的存在驅動主張，用真瀏覽器量 bundle 自己
 *
 * ── 為什麼要這支（G-23）──
 *    verify.mjs / audit-render.mjs 驗的是「內部一致」與一般模式下的對比，
 *    沒有任何一關問「空的時候是不是真的零佔位」。
 *
 * 🔴 每條都量 computed ＋ 盒子尺寸，且**每組都有負向斷言**：
 *    「有內容時長出外框」單獨成立的話，「永遠都有外框」也會通過。
 * 🔴 分母哨兵（G-187）：每組先斷言「真的找到那些元素」，
 *    否則 0 個元素時「全部都是 0 寬」會空洞地成立。
 *
 * 主張群：
 *   ① 標籤槽：空 span 寬 0 無底；有字 span 有 padding 與底色
 *   ② 訊息區：注入前盒高 0 → 注入後 padding 16 ＋ 底色 → 清空後回 0；alert 有圖示 status 沒有
 *   ③ p:empty：display none
 *   ④ :has 分隔符：extra 空 → sep 不顯示；extra 有字 → 顯示
 *   ⑤ 結構：:empty 只出現在 presence.css（layout/components 0 處）
 *   ⑥ 空白字元坑：稽核函式抓到 ws-bad 的 1 個、ws-good 的 0 個
 *
 * 用法：node scripts/_ps-claims-2026-10-20.mjs [--bundle presence-slot]
 * 退出碼：0 = 全部成立；1 = 有主張不成立
 */
import { readFileSync, existsSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const argv = process.argv.slice(2);
const bi = argv.indexOf("--bundle");
const SLUG = bi >= 0 && argv[bi + 1] ? argv[bi + 1] : "presence-slot";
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
    this.profile = `/tmp/dl-psclaims-${Date.now()}`;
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

/* ⑤ 是靜態檢查，不需要瀏覽器 */
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const emptyIn = (f) => (strip(readFileSync(join(BUNDLE, f), "utf8")).match(/:empty\b/g) || []).length;
console.log(`bundle: ${SLUG}\n\n⑤ 結構：:empty 的唯一來源`);
const pe = emptyIn("tokens/presence.css"), le = emptyIn("components/layout.css"), ce = emptyIn("components/components.css");
check("presence.css 真的有 :empty 規則（🔴 分母哨兵）", pe >= 6, `presence.css=${pe}`);
check("layout.css 與 components.css 的 :empty 是 0（註解不算）", le === 0 && ce === 0, `layout=${le} components=${ce}`);

const cdp = new CDP();
let server = null;
try {
  server = await serve(BUNDLE);
  const base = `http://127.0.0.1:${server.port}`;
  console.log(`\n瀏覽器: ${await cdp.launch()}`);
  await cdp.newPage();
  await cdp.s("Page.navigate", { url: `${base}/examples/ui-kit.html` });
  await sleep(1500);

  const sheetOk = await cdp.evaluate(`getComputedStyle(document.body).fontFamily.includes('apple-system')`);
  check("樣式真的載入了（🔴 沒載入的話下面『寬 0』會因為沒有任何規則而成立）", sheetOk);

  console.log("\n① 標籤槽");
  const t = await cdp.evaluate(`(() => {
    const sp = [...document.querySelectorAll('#tags-demo .ps-tags > span')];
    return sp.map(s => { const cs = getComputedStyle(s); const r = s.getBoundingClientRect();
      return { empty: s.matches(':empty'), w: r.width, pad: cs.paddingLeft, bg: cs.backgroundColor, tt: cs.textTransform }; });
  })()`);
  const te = t.filter((x) => x.empty), tf = t.filter((x) => !x.empty);
  check("找到 3 個槽、其中 1 個空（分母哨兵）", t.length === 3 && te.length === 1, JSON.stringify(t));
  check("空槽：寬 0、無底色", te.every((x) => x.w === 0 && x.bg === "rgba(0, 0, 0, 0)"), JSON.stringify(te));
  check("🔴 負向：有字的槽**必須**有 padding 與 #DDDDDD 底、大寫",
    tf.length === 2 && tf.every((x) => x.pad !== "0px" && x.bg === "rgb(221, 221, 221)" && x.tt === "uppercase"), JSON.stringify(tf));

  console.log("\n② 訊息區");
  const r = await cdp.evaluate(`(async () => {
    const st = document.getElementById('r-status'), al = document.getElementById('r-alert');
    const m = el => { const cs = getComputedStyle(el); return { h: el.getBoundingClientRect().height, pad: cs.paddingTop, bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, before: getComputedStyle(el,'::before').content.slice(0,24) }; };
    const o = { st0: m(st), al0: m(al) };
    document.getElementById('btn-ok').click(); document.getElementById('btn-err').click();
    /* btn-err 會清掉 status ⇒ 分開量 */
    await new Promise(x => setTimeout(x, 200));
    o.al1 = m(al); o.st1_afterErr = m(st);
    document.getElementById('btn-ok').click();
    await new Promise(x => setTimeout(x, 200));
    o.st1 = m(st); o.al1_afterOk = m(al);
    document.getElementById('btn-clr').click();
    await new Promise(x => setTimeout(x, 50));
    o.st2 = m(st); o.al2 = m(al);
    return o;
  })()`);
  check("注入前：兩個 region 盒高 0", r.st0.h === 0 && r.al0.h === 0, `status h=${r.st0.h} alert h=${r.al0.h}`);
  check("status 注入後：padding 16、#D4ECD9、8px", r.st1.pad === "16px" && r.st1.bg === "rgb(212, 236, 217)" && r.st1.radius === "8px", JSON.stringify(r.st1));
  check("alert 注入後：padding 16、#F6D6D7、有 SVG 圖示", r.al1.pad === "16px" && r.al1.bg === "rgb(246, 214, 215)" && r.al1.before.startsWith("url("), JSON.stringify(r.al1));
  check("🔴 負向：status 沒有圖示（::before 不可是 url）", !r.st1.before.startsWith("url("), `status ::before=${r.st1.before}`);
  check("🔴 負向：送出成功時錯誤框歸零（不是一次長出就永久留著）", r.al1_afterOk.h === 0, `alert h=${r.al1_afterOk.h}`);
  check("🔴 負向：清空後兩個都回到盒高 0", r.st2.h === 0 && r.al2.h === 0, `status=${r.st2.h} alert=${r.al2.h}`);

  console.log("\n③ p:empty");
  const p = await cdp.evaluate(`(() => { const ps = [...document.querySelectorAll('#p-demo p')];
    return ps.map(x => ({ empty: x.matches(':empty'), d: getComputedStyle(x).display, h: x.getBoundingClientRect().height })); })()`);
  check("3 個 p、空的那個 display:none 高 0，另兩個不是",
    p.length === 3 && p[1].empty && p[1].d === "none" && p[1].h === 0 && p[0].d === "block" && p[2].d === "block", JSON.stringify(p));

  console.log("\n④ :has 分隔符（非原站）");
  const h = await cdp.evaluate(`(() => { const g = id => getComputedStyle(document.querySelector('#' + id + ' .ps-meta__sep')).display;
    return { full: g('meta-full'), empty: g('meta-empty') }; })()`);
  check("extra 空 → 分隔符 none；🔴 負向：extra 有字 → 分隔符不可是 none", h.empty === "none" && h.full !== "none", JSON.stringify(h));

  console.log("\n⑥ 空白字元坑");
  const w = await cdp.evaluate(`(() => ({
    bad: PresenceSlot.auditWhitespaceSlots(document.getElementById('ws-bad').parentNode).length,
    good: PresenceSlot.auditWhitespaceSlots(document.getElementById('ws-good').parentNode).length,
    badW: document.querySelectorAll('#ws-bad > span')[1].getBoundingClientRect().width,
    goodW: document.querySelectorAll('#ws-good > span')[1].getBoundingClientRect().width }))()`);
  check("坑真的存在：只有空白的槽長出空 pill（寬 > 0）、真空的槽寬 0", w.badW > 0 && w.goodW === 0, JSON.stringify(w));
  check("稽核抓到 ws-bad 的 1 個；🔴 負向：ws-good 必須是 0 個", w.bad === 1 && w.good === 0, JSON.stringify(w));
  const js = readFileSync(join(BUNDLE, "components/components.bundle.js"), "utf8");
  /* 🔴 先剝 block 與 line 註解：第一版只剝 block，結果 hacks 陣列每行尾的
        `// el.hidden = !text` 說明文字被自己的 regex 命中 ⇒ 稽核器把自己報成違規。 */
  const jsCode = js.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/[^\n]*/g, "$1");
  const live = await cdp.evaluate(`(() => { try { return PresenceSlot.assertNoJsPresenceHacks(${JSON.stringify(jsCode)}); } catch (e) { return String(e.message); } })()`);
  check("bundle JS 自己沒有用 JS 判斷空值（紅線稽核，註解不算）", live === true, String(live));
  /* 🔴 負向控制：真的植入一行 hack，稽核器必須 throw —— 否則「沒報」可能只是它什麼都抓不到 */
  const planted = await cdp.evaluate(`(() => { try { PresenceSlot.assertNoJsPresenceHacks(${JSON.stringify(jsCode + "\nel.hidden = !txt;\n")}); return 'NOT-THROWN'; } catch (e) { return 'thrown'; } })()`);
  check("🔴 負向：植入 `el.hidden = !txt` 時稽核器必須 throw", planted === "thrown", planted);

  console.log("\n⑦ 首頁（home.html）");
  await cdp.s("Page.navigate", { url: `${base}/examples/home.html` });
  await sleep(1200);
  const hm = await cdp.evaluate(`(() => { const sp = [...document.querySelectorAll('.ps-tags > span')];
    const emp = sp.filter(s => s.matches(':empty'));
    return { n: sp.length, empty: emp.length, emptyW: emp.map(s => s.getBoundingClientRect().width),
      regionsH: [...document.querySelectorAll('[role=status],[role=alert]')].map(e => e.getBoundingClientRect().height),
      ws: PresenceSlot.auditWhitespaceSlots().length }; })()`);
  check("12 個槽、4 個空、全部寬 0；兩個 region 盒高 0；全頁零空白槽",
    hm.n === 12 && hm.empty === 4 && hm.emptyW.every((x) => x === 0) && hm.regionsH.every((x) => x === 0) && hm.ws === 0, JSON.stringify(hm));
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
