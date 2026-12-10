#!/usr/bin/env node
/* 2026-10-10 主張驗證：chain-brake 的五條主張，用真瀏覽器量 bundle 自己
 *
 * ── 為什麼要這支（G-23：沒有現成工具驗這個維度的核心主張）──
 *    verify.mjs / audit-render.mjs 驗的是「內部一致」（G-7），
 *    沒有任何一關問「捲到底之後祖先真的不動嗎」。
 *
 * 🔴 本維度的失敗模式特別陰險，三種都是**靜默**的：
 *      ① 宣告寫在**不可捲**的元素上 ⇒ 捲動鏈不經過它 ⇒ 完全沒效果
 *      ② @import 順序錯 ⇒ 規則被基線蓋掉 ⇒ 規則還在 CSSOM 裡但 computed 是 auto
 *      ③ grid 項目沒有 min-height:0 ⇒ 被內容撐開 ⇒ 永遠不捲
 *    ⇒ 🔴 所以每一條都量 **computed 值 ＋ 該元素是否真的可捲**，
 *      不是「規則存在嗎」。
 *
 * 🔴 每一條都有**負向斷言**（「不該是那個值」），不只正向。
 *    只驗一個方向的話，「全站都是 auto」或「全站都是 contain」會整組通過。
 *    ⚠️ 這是 CLAUDE.md 的紅線：「該響時響」與「不該響時靜默」都要測。
 *
 * 用法：node scripts/_cb-claims-2026-10-10.mjs [--bundle <slug>]
 * 退出碼：0 = 全部成立；1 = 有主張不成立（印出哪一條）
 */
import { spawn } from "node:child_process";
import { readFileSync, existsSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const argv = process.argv.slice(2);
const bi = argv.indexOf("--bundle");
const SLUG = bi >= 0 && argv[bi + 1] && !argv[bi + 1].startsWith("--") ? argv[bi + 1] : "chain-brake";
const BUNDLE = join(ROOT, "bundles", SLUG);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));


const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript", ".woff2": "font/woff2", ".woff": "font/woff",
  ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json",
};

/* ── 靜態伺服器：file:// 下 sheet.cssRules 會擲 SecurityError（G-98），所以走 http ── */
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
  constructor() {
    this.id = 0; this.pending = new Map(); this.ws = null; this.proc = null;
    this.closed = false; this.hooked = false; this.profile = null;
  }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-pbclaims-${Date.now()}`;
    this.proc = spawn(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox",
      `--remote-debugging-port=${this.port}`, `--user-data-dir=${this.profile}`,
      "--no-first-run", "--disable-extensions", "--disable-sync",
      "--disable-background-networking", "--disable-features=Translate",
      "--mute-audio", "--window-size=1440,900", "about:blank",
    ], { stdio: "ignore", detached: true });
    /* 🔴 spawn 的下一行就掛，不可等啟動成功 —— 等待迴圈是最容易洩漏的窗口 */
    this.#hook();

    const t0 = Date.now();
    let ver;
    while (Date.now() - t0 < 25000) {
      try {
        const r = await fetch(`http://127.0.0.1:${this.port}/json/version`);
        if (r.ok) { ver = await r.json(); break; }
      } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error("Chrome CDP 啟動逾時");

    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = () => rej(new Error("CDP WebSocket 連線失敗"));
    });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? rej(new Error(m.method + ": " + JSON.stringify(m.error))) : res(m.result);
      }
    };
    return ver.Browser;
  }
  #hook() {
    if (this.hooked) return;
    this.hooked = true;
    this.onExit = () => this.close();
    /* 🔴 SIGINT handler 必須自己 process.exit()，否則裝了反而讓 Ctrl-C 失效 */
    this.onSignal = (sig) => { this.close(); process.exit(sig === "SIGINT" ? 130 : 143); };
    process.on("exit", this.onExit);
    process.on("SIGINT", this.onSignal);
    process.on("SIGTERM", this.onSignal);
    process.on("SIGHUP", this.onSignal);
  }
  #unhook() {
    try {
      process.off("exit", this.onExit);
      process.off("SIGINT", this.onSignal);
      process.off("SIGTERM", this.onSignal);
      process.off("SIGHUP", this.onSignal);
    } catch {}
  }
  send(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const msg = { id: ++this.id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(msg.id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(() => {
        if (this.pending.has(msg.id)) { this.pending.delete(msg.id); rej(new Error(`${method} 逾時`)); }
      }, 60000);
    });
  }
  /* 🔴 Browser 層的 WebSocket 不吃 Page.* / Runtime.* —— 必須先建 target 並 attach，
        之後每個呼叫都要帶 sessionId（照 capture.mjs 的 newPage() 模式）。
        ⚠️ 第一版漏了這步，錯誤訊息是 `'Page.enable' wasn't found`，
           讀起來像「CDP 版本不支援」而不是「你連錯層了」。 */
  async newPage() {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    this.sid = sessionId;
    await this.send("Page.enable", {}, sessionId);
    await this.send("Runtime.enable", {}, sessionId);
    await this.send("DOM.enable", {}, sessionId);
    await this.send("CSS.enable", {}, sessionId);
    await this.send("Log.enable", {}, sessionId).catch(() => {});
    return sessionId;
  }
  /* 帶 sessionId 的捷徑，讓主流程與主張程式碼不必每次傳 */
  s(method, params = {}) { return this.send(method, params, this.sid); }
  async evaluate(expression) {
    const r = await this.s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "eval 失敗");
    return r.result.value;
  }
  close() {
    if (this.closed) return;   /* 🔴 冪等：exit handler、訊號、finally 都會叫它 */
    this.closed = true;
    try { this.ws?.close(); } catch {}
    try { process.kill(-this.proc.pid, "SIGKILL"); } catch { try { this.proc?.kill("SIGKILL"); } catch {} }
    if (this.profile?.startsWith("/tmp/")) {
      try { rmSync(this.profile, { recursive: true, force: true }); } catch {}
    }
    this.#unhook();
  }
}

/* ════════════════════════════════════════════════════════════════
   主張
   ════════════════════════════════════════════════════════════════ */
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}

const cdp = new CDP();
let server = null;
try {
  server = await serve(BUNDLE);
  const base = `http://127.0.0.1:${server.port}`;
  const browser = await cdp.launch();
  console.log(`瀏覽器: ${browser}\nbundle: ${SLUG}\n`);
  await cdp.newPage();

  /* ───────────────────────────────────────────────────────────
     主張 1：捲動容器真的拿到 contain，而且真的可捲
     🔴 兩件事要一起成立 —— 只驗 computed 值會讓「宣告在不可捲元素上」通過
     ─────────────────────────────────────────────────────────── */
  await cdp.s("Page.navigate", { url: `${base}/examples/ui-kit.html` });
  await sleep(2200);

  const m1 = await cdp.evaluate(`(() => {
    const pick = (id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        id,
        ob: cs.getPropertyValue("overscroll-behavior-y").trim(),
        obx: cs.getPropertyValue("overscroll-behavior-x").trim(),
        gutter: cs.getPropertyValue("scrollbar-gutter").trim(),
        anchor: cs.getPropertyValue("overflow-anchor").trim(),
        vScroll: el.scrollHeight > el.clientHeight + 1,
        hScroll: el.scrollWidth > el.clientWidth + 1,
        sh: el.scrollHeight, ch: el.clientHeight,
        sw: el.scrollWidth, cw: el.clientWidth,
      };
    };
    return {
      contain: pick("k-contain"),
      stable: pick("k-stable"),
      shadow: pick("k-shadow"),
      inert: pick("k-inert"),
      xaxis: pick("k-x"),
    };
  })()`);

  console.log("【主張 1】捲動容器拿到 contain 且真的可捲");
  check("k-contain 的 computed overscroll-behavior-y === contain",
    m1.contain && m1.contain.ob === "contain",
    `實測 "${m1.contain?.ob}"（🔴 若是 auto 代表 @import 順序錯、規則被蓋掉）`);
  check("k-contain 真的可捲（宣告才有效果）",
    m1.contain && m1.contain.vScroll,
    `scrollHeight/clientHeight = ${m1.contain?.sh}/${m1.contain?.ch}`);
  check("k-shadow 也拿到 contain（邊緣淡出不影響邊界）",
    m1.shadow && m1.shadow.ob === "contain" && m1.shadow.vScroll,
    `ob="${m1.shadow?.ob}" 可捲=${m1.shadow?.vScroll}`);

  /* 🔴 負向斷言①：contain 不可以是 none
     原站 11 處全部是 contain，一處 none 都沒有。寫成 none 會連
     Android 的下拉更新一起關掉，而桌機上看起來一模一樣。 */
  check("🔴 負向：overscroll-behavior 不可以是 none（原站 0 處用 none）",
    m1.contain && m1.contain.ob !== "none",
    `實測 "${m1.contain?.ob}"`);

  /* 🔴 負向斷言②：單軸容器只截一個軸
     k-x 應該 x=contain 而 y 仍是 auto —— 否則「單軸」這個主張是假的。 */
  console.log("\n【主張 2】單軸截斷只截一個軸");
  check("k-x 的 overscroll-behavior-x === contain",
    m1.xaxis && m1.xaxis.obx === "contain",
    `x="${m1.xaxis?.obx}"`);
  check("🔴 負向：k-x 的 overscroll-behavior-y 仍是 auto（縱向要能帶動整頁）",
    m1.xaxis && m1.xaxis.ob === "auto",
    `y="${m1.xaxis?.ob}"（若也是 contain，則「單軸」是假的）`);
  check("k-x 真的橫向可捲",
    m1.xaxis && m1.xaxis.hScroll,
    `scrollWidth/clientWidth = ${m1.xaxis?.sw}/${m1.xaxis?.cw}`);

  /* ───────────────────────────────────────────────────────────
     主張 3：scrollbar-gutter 的 token 真的分成兩種結果
     🔴 這條最容易假通過：兩個容器都寫了 scrollbar-gutter，
        但若 token 沒生效，兩邊都會是 auto —— 而「都有宣告」看起來很正常。
     ─────────────────────────────────────────────────────────── */
  console.log("\n【主張 3】gutter token 真的分出 auto 與 stable 兩種結果");
  check("k-contain 的 scrollbar-gutter === auto（原站的值）",
    m1.contain && m1.contain.gutter === "auto",
    `實測 "${m1.contain?.gutter}"`);
  check("k-stable 的 scrollbar-gutter === stable（本 bundle 的延伸）",
    m1.stable && m1.stable.gutter === "stable",
    `實測 "${m1.stable?.gutter}"`);
  check("🔴 負向：兩者必須不同（相同代表 token 沒生效）",
    m1.contain && m1.stable && m1.contain.gutter !== m1.stable.gutter,
    `auto 側="${m1.contain?.gutter}" stable 側="${m1.stable?.gutter}"`);

  /* ───────────────────────────────────────────────────────────
     主張 4：「宣告了但不可捲」會被稽核抓到
     🔴 這是本 bundle 自己的稽核函式，必須驗它**真的有鑑別力** ——
        k-inert 是刻意做的反例（只有兩行、不可捲）。
        ⚠️ 若稽核回報 inertCount === 0，那支稽核就是壞的。
     ─────────────────────────────────────────────────────────── */
  console.log("\n【主張 4】稽核抓得到「宣告了但不可捲」");
  const m4 = await cdp.evaluate(`(() => {
    const a = window.cb.auditInertDeclarations(document);
    return {
      declaredCount: a.declaredCount,
      inertCount: a.inertCount,
      inertSelectors: a.inert.map(r => r.selector),
      inertHasKInert: a.inert.some(r => r.selector.indexOf("k-inert") >= 0),
    };
  })()`);
  check("稽核找到多個宣告邊界的元素",
    m4.declaredCount >= 4,
    `declaredCount=${m4.declaredCount}`);
  check("🔴 稽核抓到刻意做的反例 k-inert（有鑑別力）",
    m4.inertHasKInert,
    `inertCount=${m4.inertCount} → ${JSON.stringify(m4.inertSelectors)}`);
  check("🔴 負向：稽核不可以把可捲的 k-contain 也報成 inert",
    !m4.inertSelectors.some((s) => s.indexOf("k-contain") >= 0),
    `inert 清單=${JSON.stringify(m4.inertSelectors)}`);

  /* ───────────────────────────────────────────────────────────
     主張 5：紅線稽核 assertNoJsScrollHacks 兩個方向都對
     🔴 CLAUDE.md 紅線：「該響時響」與「不該響時靜默」都要測。
        只測一個方向的話，「永遠都響」或「永遠不響」都會全綠。
     ─────────────────────────────────────────────────────────── */
  console.log("\n【主張 5】紅線稽核兩個方向都對");
  const m5a = await cdp.evaluate(`(() => {
    try { window.cb.assertNoJsScrollHacks(document); return { threw: false }; }
    catch (e) { return { threw: true, msg: e.message }; }
  })()`);
  check("乾淨的頁面上不響（不該響時靜默）",
    m5a.threw === false,
    m5a.threw ? `誤報：${m5a.msg}` : "通過");

  /* 植入一個 JS 捲動 hack，它必須響 */
  const m5b = await cdp.evaluate(`(() => {
    document.body.style.paddingRight = "15px";   /* 典型的捲軸寬度補償 */
    let r;
    try { window.cb.assertNoJsScrollHacks(document); r = { threw: false }; }
    catch (e) { r = { threw: true, msg: e.message }; }
    document.body.style.paddingRight = "";       /* 還原 */
    return r;
  })()`);
  check("🔴 植入 inline 右側補償後**必須**響（該響時響）",
    m5b.threw === true,
    m5b.threw ? `訊息含關鍵字：${/scrollbar-gutter/.test(m5b.msg)}` : "🔴 植入了卻沒響 ⇒ 稽核無鑑別力");

  const m5c = await cdp.evaluate(`(() => {
    document.body.style.overflow = "hidden";     /* 鎖背景捲動的舊做法 */
    let r;
    try { window.cb.assertNoJsScrollHacks(document); r = { threw: false }; }
    catch (e) { r = { threw: true, msg: e.message }; }
    document.body.style.overflow = "";
    return r;
  })()`);
  check("🔴 植入 body overflow:hidden 後**必須**響",
    m5c.threw === true,
    m5c.threw ? "有響" : "🔴 植入了卻沒響");

  const m5d = await cdp.evaluate(`(() => {
    try { window.cb.assertNoJsScrollHacks(document); return { threw: false }; }
    catch (e) { return { threw: true, msg: e.message }; }
  })()`);
  check("🔴 還原之後回到靜默（證明是植入造成的，不是永遠都響）",
    m5d.threw === false,
    m5d.threw ? `還原後仍響：${m5d.msg}` : "通過");

  /* ───────────────────────────────────────────────────────────
     主張 6：home.html 的軸② —— sentinel 不可當錨點
     ─────────────────────────────────────────────────────────── */
  console.log("\n【主張 6】軸②：sentinel 的 overflow-anchor === none");
  await cdp.s("Page.navigate", { url: `${base}/examples/home.html` });
  await sleep(2200);
  const m6 = await cdp.evaluate(`(() => {
    const feed = document.querySelector(".cb-feed");
    const sen = document.querySelector(".cb-feed__sentinel");
    return {
      feedAnchor: feed ? getComputedStyle(feed).getPropertyValue("overflow-anchor").trim() : null,
      senAnchor: sen ? getComputedStyle(sen).getPropertyValue("overflow-anchor").trim() : null,
      feedScrollable: feed ? feed.scrollHeight > feed.clientHeight + 1 : null,
    };
  })()`);
  check("sentinel 的 overflow-anchor === none（宣告 none 才是在用這個功能）",
    m6.senAnchor === "none",
    `實測 "${m6.senAnchor}"`);
  check("🔴 負向：容器本身必須是 auto（不可以連容器一起關掉）",
    m6.feedAnchor === "auto",
    `容器="${m6.feedAnchor}"（若也是 none，整個錨定機制就被關掉了）`);
  check("feed 容器真的可捲",
    m6.feedScrollable === true,
    `可捲=${m6.feedScrollable}`);

} finally {
  try { server?.close(); } catch {}
  cdp.close();
}

const bad = results.filter((r) => !r.ok);
console.log(`\n${"#".repeat(70)}`);
console.log(`${results.length - bad.length}/${results.length} 條主張成立`);
if (bad.length) {
  console.log("🔴 不成立：");
  bad.forEach((r) => console.log(`   - ${r.name}\n     ${r.detail || ""}`));
}
process.exit(bad.length ? 1 : 0);
