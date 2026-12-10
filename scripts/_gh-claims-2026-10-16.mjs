#!/usr/bin/env node
/* 2026-10-16 主張驗證：gutter-hold 的邊界主張，用真瀏覽器量 bundle 自己
 *
 * ── 為什麼要這支（G-23：沒有現成工具驗這個維度的核心主張）──
 *    verify.mjs / audit-render.mjs 驗的是「內部一致」（G-7），
 *    沒有任何一關問「捲軸出現時版面有沒有橫跳」。
 *
 * 🔴 本維度的失敗模式特別陰險，三種都是**靜默**的：
 *      ① 宣告寫在**不可捲**的元素上 ⇒ 捲動鏈不經過它 ⇒ 完全沒效果
 *      ② @import 順序錯 ⇒ 規則被基線蓋掉 ⇒ 規則還在 CSSOM 裡但 computed 是 auto
 *      ③ `scrollbar-gutter` 寫在 `overflow: visible` 的元素上 ⇒ 無效
 *    ⇒ 🔴 所以每一條都量 **computed 值 ＋ 該元素是否真的可捲**。
 *
 * 🔴 每一條都有**負向斷言**（「不該是那個值」），不只正向。
 *    只驗一個方向的話，「全站都是 auto」或「全站都是 contain」會整組通過。
 *    ⚠️ 本份特別需要：識別度是「**單軸**」，而
 *       「兩軸都 contain」與「只有橫軸 contain」在**正向斷言下都通過**。
 *
 * 🔴 主張 ③ 量的是「實際像素寬度」不是 computed 字串 ——
 *    `scrollbar-gutter: stable` 的意義是「捲軸出現時內容寬度不變」，
 *    那只能靠**加內容前後各量一次 clientWidth** 才驗得到。
 *    computed 說 stable 但量不出效果的情況是真的存在的（失敗模式 ③）。
 *
 * 用法：node scripts/_gh-claims-2026-10-16.mjs [--bundle <slug>]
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
const SLUG = bi >= 0 && argv[bi + 1] && !argv[bi + 1].startsWith("--") ? argv[bi + 1] : "gutter-hold";
const BUNDLE = join(ROOT, "bundles", SLUG);
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript", ".woff2": "font/woff2", ".svg": "image/svg+xml",
  ".png": "image/png", ".json": "application/json",
};

/* file:// 下 sheet.cssRules 會擲 SecurityError（G-98），所以走 http */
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
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-ghclaims-${Date.now()}`;
    this.proc = spawn(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox",
      `--remote-debugging-port=${this.port}`, `--user-data-dir=${this.profile}`,
      "--no-first-run", "--disable-extensions", "--disable-sync",
      "--disable-background-networking", "--mute-audio",
      /* 🔴 強制「有實體寬度的捲軸」—— macOS 預設是 overlay scrollbar，
            寬度為 0，於是 stable 與 auto 量起來一模一樣，
            整組主張會在「看起來通過」的狀態下其實沒驗到東西。
         ⚠️ 第一版我寫的是 `--force-renderer-accessibility`，**那跟捲軸毫無關係**
            （它開的是無障礙樹），而我還在這段註解裡寫了理由 ——
            ＝「聽起來負責的理由包著沒查證的事實」。
            實測：掛它之後 overlay 依舊，兩格都縮 0px。
            正解是關掉 Blink 的 OverlayScrollbar feature。 */
      "--disable-features=OverlayScrollbar",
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

const cdp = new CDP();
let server = null;
try {
  server = await serve(BUNDLE);
  const base = `http://127.0.0.1:${server.port}`;
  console.log(`瀏覽器: ${await cdp.launch()}\nbundle: ${SLUG}\n`);
  await cdp.newPage();
  await cdp.s("Page.navigate", { url: `${base}/examples/ui-kit.html` });
  await sleep(2500);

  /* ═══ 主張群 ①：捲軸槽預留 ══════════════════════════════════ */
  console.log("① scrollbar-gutter: stable —— 量實際寬度，不只量 computed");

  const g1 = await cdp.evaluate(`(() => {
    const a = document.getElementById("pane-auto");
    const s = document.getElementById("pane-stable");
    const grow = document.getElementById("btn-grow");
    const snap = () => ({
      aCS: getComputedStyle(a).getPropertyValue("scrollbar-gutter").trim(),
      sCS: getComputedStyle(s).getPropertyValue("scrollbar-gutter").trim(),
      aW: a.clientWidth, sW: s.clientWidth,
      aScroll: a.scrollHeight > a.clientHeight + 1,
      sScroll: s.scrollHeight > s.clientHeight + 1,
    });
    const before = snap();
    for (let i = 0; i < 12; i++) grow.click();
    const after = snap();
    return { before, after, sbw: window.innerWidth - document.documentElement.clientWidth };
  })()`);

  check("兩格的 computed 分別是 auto 與 stable（🔴 負向：stable 那格不可以是 auto）",
    g1.before.aCS === "auto" && g1.before.sCS === "stable",
    `auto 格=${g1.before.aCS}  stable 格=${g1.before.sCS}`);

  check("加內容後兩格都真的變成可捲（🔴 不可捲的話這組主張沒驗到東西）",
    g1.after.aScroll && g1.after.sScroll,
    `auto 格可捲=${g1.after.aScroll}  stable 格可捲=${g1.after.sScroll}`);

  /* 🔴 關鍵的一條：auto 那格的寬度會縮、stable 那格不會。
        ⚠️ 若平台是 overlay scrollbar（寬度 0），兩邊都不會縮 ——
           那時這條**不是通過，是量不到**，必須明確區分。 */
  const aShrank = g1.before.aW - g1.after.aW;
  const sShrank = g1.before.sW - g1.after.sW;
  const overlay = aShrank === 0 && sShrank === 0;
  if (overlay) {
    check("🔴 捲軸實體寬度 = 0（overlay scrollbar 平台）⇒ 本條無法量測，不計為通過",
      false,
      `auto 縮 ${aShrank}px、stable 縮 ${sShrank}px —— 兩邊都 0。` +
      `window-documentElement 差 ${g1.sbw}px。` +
      `這不是 bundle 的問題，是量測環境沒有實體捲軸（見檔頭 --force 旗標）`);
  } else {
    check("auto 那格的內容寬度會縮（＝沒有預留槽的證據）",
      aShrank > 0, `縮了 ${aShrank}px`);
    check("🔴 stable 那格的內容寬度完全不變（本份的核心主張）",
      sShrank === 0, `縮了 ${sShrank}px（必須是 0）`);
  }

  /* ═══ 主張群 ②：單軸截斷 ═══════════════════════════════════ */
  console.log("\n② overscroll-behavior 分軸（🔴 正向＋負向都要，否則單軸是假的）");

  const g2 = await cdp.evaluate(`(() => {
    const cs = getComputedStyle(document.documentElement);
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const c = getComputedStyle(el);
      return { x: c.getPropertyValue("overscroll-behavior-x").trim(),
               y: c.getPropertyValue("overscroll-behavior-y").trim(),
               scrollableY: el.scrollHeight > el.clientHeight + 1,
               scrollableX: el.scrollWidth > el.clientWidth + 1 };
    };
    return {
      html: { x: cs.getPropertyValue("overscroll-behavior-x").trim(),
              y: cs.getPropertyValue("overscroll-behavior-y").trim(),
              scrollableY: document.documentElement.scrollHeight >
                           document.documentElement.clientHeight + 1 },
      table: pick(".gh-table-scroll"),
      listbox: pick(".gh-listbox"),
      toast: pick(".gh-toast-layer"),
    };
  })()`);

  check("html 的橫軸是 contain", g2.html.x === "contain", `ob-x=${g2.html.x}`);
  check("🔴 html 的縱軸必須是 auto（負向：寫成 contain 會關掉下拉更新與橡皮筋，而桌機看不出來）",
    g2.html.y === "auto", `ob-y=${g2.html.y}`);
  check("html 真的可縱捲（否則上面兩條沒有意義）",
    g2.html.scrollableY, `scrollHeight > clientHeight = ${g2.html.scrollableY}`);

  check("表格容器橫軸 contain 且縱軸留 auto（單軸）",
    g2.table && g2.table.x === "contain" && g2.table.y === "auto",
    `ob-x=${g2.table?.x} ob-y=${g2.table?.y}`);

  /* 🔴 表格在 1440 寬下 7 欄塞得進去 ⇒ scrollWidth == clientWidth ⇒ 不可捲。
        第一版我在 1440 下斷言「表格真的可橫捲」，它紅了 ——
        ⚠️ 那不是 bundle 壞掉，是**我把量測視窗設得太寬**。
        🔴 但也不可以把這條斷言刪掉（那才是「改判準遷就資料」）——
           正解是縮到真的會溢出的寬度再量，因為
           「宣告在不可捲元素上完全沒效果」正是本維度的失敗模式 ①。 */
  await cdp.s("Emulation.setDeviceMetricsOverride", {
    width: 720, height: 900, deviceScaleFactor: 1, mobile: false,
  });
  await sleep(900);
  const g2b = await cdp.evaluate(`(() => {
    const el = document.querySelector(".gh-table-scroll");
    const c = getComputedStyle(el);
    return { x: c.getPropertyValue("overscroll-behavior-x").trim(),
             y: c.getPropertyValue("overscroll-behavior-y").trim(),
             sw: el.scrollWidth, cw: el.clientWidth,
             scrollableX: el.scrollWidth > el.clientWidth + 1 };
  })()`);
  await cdp.s("Emulation.clearDeviceMetricsOverride");
  await sleep(600);

  check("表格容器在 720px 寬下真的可橫捲（🔴 宣告在不可捲的元素上完全沒效果）",
    g2b.scrollableX, `scrollWidth ${g2b.sw} > clientWidth ${g2b.cw}`);
  check("🔴 換了視窗寬之後它的單軸宣告仍然成立（斷點不該把邊界規則換掉）",
    g2b.x === "contain" && g2b.y === "auto", `ob-x=${g2b.x} ob-y=${g2b.y}`);

  check("清單容器兩軸都 contain（它是彈層，整個截斷）",
    g2.listbox && g2.listbox.x === "contain" && g2.listbox.y === "contain",
    `ob-x=${g2.listbox?.x} ob-y=${g2.listbox?.y}`);
  check("清單容器真的可縱捲", g2.listbox?.scrollableY, `=${g2.listbox?.scrollableY}`);

  check("toast 覆蓋層兩軸 contain", g2.toast && g2.toast.x === "contain" && g2.toast.y === "contain",
    `ob-x=${g2.toast?.x} ob-y=${g2.toast?.y}`);

  /* ═══ 主張群 ③：捲軸 token 收斂 ═════════════════════════════ */
  console.log("\n③ 捲軸外觀收斂成 token（切主題時跟著換）");

  const g3 = await cdp.evaluate(`(() => {
    const read = () => {
      const t = document.querySelector(".gh-table-scroll");
      const c = document.querySelector(".gh-code-scroll");
      const l = document.querySelector(".gh-listbox");
      const toast = document.querySelector(".gh-toast-layer");
      const g = (el) => { const s = getComputedStyle(el); return {
        w: s.getPropertyValue("scrollbar-width").trim(),
        c: s.getPropertyValue("scrollbar-color").trim() }; };
      return { table: g(t), code: g(c), list: g(l), toast: g(toast),
               rootThumb: getComputedStyle(document.documentElement)
                            .getPropertyValue("--gh-scrollbar-thumb").trim() };
    };
    const dark = read();
    document.documentElement.setAttribute("data-prefers-color", "light");
    const light = read();
    document.documentElement.setAttribute("data-prefers-color", "dark");
    return { dark, light };
  })()`);

  const d = g3.dark, l = g3.light;
  check("三個捲動容器的 scrollbar-width 全部是 thin（＝讀同一個 token）",
    [d.table.w, d.code.w, d.list.w].every((x) => x === "thin"),
    `table=${d.table.w} code=${d.code.w} list=${d.list.w}`);
  check("🔴 toast 覆蓋層是 none（負向：它不可以跟其他容器一樣是 thin —— 原站刻意藏它）",
    d.toast.w === "none", `toast=${d.toast.w}`);
  check("🔴 切主題後 thumb 色真的變（負向：相同就代表 token 沒接上）",
    d.rootThumb !== l.rootThumb && !!d.rootThumb && !!l.rootThumb,
    `dark="${d.rootThumb}"  light="${l.rootThumb}"`);
  check("切主題後容器的 scrollbar-color 跟著變（不是各自寫死）",
    d.table.c !== l.table.c,
    `dark=${d.table.c}\n       light=${l.table.c}`);

  /* ═══ 主張群 ④：落點補償與覆蓋層點擊 ═══════════════════════ */
  console.log("\n④ 落點補償與覆蓋層（兩個會靜默壞掉的配套）");

  const g4 = await cdp.evaluate(`(() => {
    const target = document.getElementById("gutter");
    const sm = getComputedStyle(target).getPropertyValue("scroll-margin-block-start").trim();
    const header = document.querySelector(".gh-header");
    const hh = header ? header.getBoundingClientRect().height : 0;
    const layer = document.querySelector(".gh-toast-layer");
    const layerPE = getComputedStyle(layer).pointerEvents;
    document.getElementById("btn-toast").click();
    const toast = layer.querySelector(".gh-toast");
    const toastPE = toast ? getComputedStyle(toast).pointerEvents : null;
    /* 覆蓋層蓋住的位置，實際點到的是誰 */
    const r = layer.getBoundingClientRect();
    const hit = document.elementFromPoint(Math.round(r.left + r.width / 2), 300);
    return { sm, hh, layerPE, toastPE, hitTag: hit ? hit.tagName + "." + (hit.className || "") : null };
  })()`);

  check("anchor 落點補償 ≥ sticky 頁首高度（否則跳過去會被蓋住）",
    parseFloat(g4.sm) >= g4.hh, `scroll-margin=${g4.sm}  頁首高=${g4.hh}px`);
  check("🔴 覆蓋層 pointer-events: none（負向：auto 會讓整頁點不到東西）",
    g4.layerPE === "none", `layer=${g4.layerPE}`);
  check("🔴 但 toast 本身是 auto（只關容器會讓 toast 自己也點不到）",
    g4.toastPE === "auto", `toast=${g4.toastPE}`);
  check("覆蓋層區域實際點到的不是覆蓋層自己",
    g4.hitTag && !/gh-toast-layer/.test(g4.hitTag), `elementFromPoint → ${g4.hitTag}`);

  /* ═══ 主張群 ⑤：原站沒有的東西，本份不假裝有 ═════════════ */
  console.log("\n⑤ 誠實性斷言（原站 0 處的軸，本 bundle 也必須是 0）");

  const g5 = await cdp.evaluate(`(() => {
    let anchorDecls = 0, gutterStableGlobal = 0, total = 0;
    /* 🔴 第一版的 walk 回報 total=0，原因不是「沒有規則」而是
          本 bundle 的 styles.css 只有 5 條 @import ——
          CSSImportRule 既沒有 .style 也沒有 .cssRules，
          真正的規則在 **r.styleSheet.cssRules** 裡。
       ⚠️ 而 total=0 會讓下面兩條「因為是 0 而通過」——
          那正是這條哨兵斷言在防的事，它自己抓到了自己。
       ⚠️ 註：這段註解原本用反引號括屬性名，而整段是 template literal
          ⇒ 反引號直接把字串截斷，Node 報 "missing ) after argument list"。
          **在注入瀏覽器的字串裡不要用反引號。** */
    const walk = (rs) => {
      for (const r of rs || []) {
        if (r.styleSheet) {                       /* @import */
          let inner; try { inner = r.styleSheet.cssRules; } catch { continue; }
          walk(inner);
          continue;
        }
        /* 🔴 r.style 必須在 r.cssRules **之前**檢查。
              Chrome 支援 CSS nesting 之後，普通的 CSSStyleRule
              **也有 .cssRules**（一個空的 CSSRuleList，truthy），
              於是 "if (r.cssRules)" 對每一條規則都成立 ⇒ 全部遞迴進空清單
              ⇒ total 永遠是 0。
           ⚠️ 診斷時 trace 顯示 import→3 / 2 / 19 / 26 / 13（規則讀得到）
              但 total=0 —— **「讀得到」與「數得到」是兩件事**。
           🔴 這個 bug 的方向是讓所有計數歸零，而 ⑤ 的兩條斷言
              正是「必須是 0」⇒ 它們會**因為壞掉而通過**。
              只有那條 total > 50 的哨兵攔得住。
           ⚠️ 註：本段註解第一版用反引號括屬性名，而整段是 template literal
              ⇒ 第二次踩同一個坑。**注入字串裡一律不用反引號。** */
        if (r.style) {
          total++;
          if (r.style.getPropertyValue("overflow-anchor").trim()) anchorDecls++;
          const g = r.style.getPropertyValue("scrollbar-gutter").trim();
          if (g.startsWith("stable") &&
              /^(html|body|:root|\\*)$/.test((r.selectorText || "").trim()))
            gutterStableGlobal++;
        }
        /* 巢狀規則與 @media / @supports 的子規則都要往下走 */
        if (r.cssRules && r.cssRules.length) walk(r.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      walk(rules);
    }
    return { anchorDecls, gutterStableGlobal, total };
  })()`);

  check(`CSSOM 真的讀得到規則（${g5.total} 條）—— 🔴 讀不到的話下面兩條會「因為是 0 而通過」`,
    g5.total > 50, `total=${g5.total}`);
  check("overflow-anchor 宣告數 = 0（原站 0 處，不填假的實作）",
    g5.anchorDecls === 0, `${g5.anchorDecls} 條`);
  check("🔴 scrollbar-gutter: stable 沒有寫在 html/body/:root 上（原站也沒有，全域開會永遠留白邊）",
    g5.gutterStableGlobal === 0, `${g5.gutterStableGlobal} 條`);

  /* ═══ 主張群 ⑥：邊界屬性單一來源 ═══════════════════════════════
     🔴 這組取代那條已查證為冗餘的「boundary.css 必須最後載入」。
        實測 boundary 的 16 個選擇器與 components/layout **零交集**
        ⇒ 把 boundary.css 移到最前面，上面 24 條全部照樣綠
        ⇒ 那不是斷言不夠，**是那條主張本來沒有東西可以蓋**
          （「植入全綠有三種解釋」的第 ③ 種）。
     ⇒ 改成守一條更強的性質：**邊界屬性只准出現在 boundary.css**。
        順序是「希望不要被蓋掉」，單一來源是「不可能被蓋掉」。 */
  console.log("\n⑥ 邊界屬性單一來源（取代「必須最後載入」那條冗餘主張）");

  const BOUNDARY_PROPS = [
    "overscroll-behavior", "overscroll-behavior-x", "overscroll-behavior-y",
    "scrollbar-gutter", "scrollbar-width", "scrollbar-color",
    "overflow-anchor", "scroll-margin-block-start", "overflow-clip-margin",
  ];
  const g6 = await cdp.evaluate(`(() => {
    const PROPS = ${JSON.stringify(BOUNDARY_PROPS)};
    const perFile = {};
    const walkSheet = (sheet, file) => {
      let rules; try { rules = sheet.cssRules; } catch { return; }
      const walk = (rs) => {
        for (const r of rs || []) {
          if (r.styleSheet) {
            walkSheet(r.styleSheet, (r.href || "?").split("/").pop());
            continue;
          }
          if (r.style) {
            for (const p of PROPS) {
              if (r.style.getPropertyValue(p).trim()) {
                perFile[file] = perFile[file] || {};
                perFile[file][p] = (perFile[file][p] || 0) + 1;
              }
            }
          }
          if (r.cssRules && r.cssRules.length) walk(r.cssRules);
        }
      };
      walk(rules);
    };
    for (const s of document.styleSheets)
      walkSheet(s, s.href ? s.href.split("/").pop() : "(inline-demo)");
    return perFile;
  })()`);

  const files = Object.keys(g6);
  /* 示範頁自己的 <style> 不算（它不是 bundle 的一部分） */
  const cssFiles = files.filter((f) => f !== "(inline-demo)");
  const outside = cssFiles.filter((f) => f !== "boundary.css");
  check("邊界屬性真的被找到（🔴 一個都沒找到的話下一條會「因為是空的而通過」）",
    cssFiles.includes("boundary.css") &&
      Object.keys(g6["boundary.css"] || {}).length >= 5,
    `boundary.css 裡有 ${Object.keys(g6["boundary.css"] || {}).length} 種邊界屬性：` +
    Object.entries(g6["boundary.css"] || {}).map(([k, v]) => `${k}×${v}`).join(" "));
  check("🔴 boundary.css 以外的 bundle 檔案一條邊界屬性都沒有（單一來源）",
    outside.length === 0,
    outside.length
      ? outside.map((f) => `${f}: ${Object.keys(g6[f]).join(",")}`).join(" / ")
      : "零外洩");

} catch (e) {
  console.error("\n🔴 驗證過程本身失敗：" + e.message);
  results.push({ name: "驗證器執行", ok: false, detail: e.message });
} finally {
  cdp.close();
  server?.close();
}

const bad = results.filter((r) => !r.ok);
console.log(`\n${"═".repeat(62)}\n${results.length - bad.length}/${results.length} 條成立`);
if (bad.length) {
  console.log("\n不成立：");
  for (const b of bad) console.log(`  🔴 ${b.name}\n     ${b.detail ?? ""}`);
}
process.exit(bad.length ? 1 : 0);
