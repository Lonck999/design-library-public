#!/usr/bin/env node
/* 2026-10-10 chain-brake 原站現場量測（三件事一次做完，開真瀏覽器量 heroui.com）
 *
 * 🔴 這支量的是**原站**，不是 bundle —— 它產出的是「設計依據」。
 *    bundle 自己的主張驗證另開一支（_cb-claims）。照 pointer-branch 的
 *    _pb-src / _pb-claims 兩支分工。
 *
 * ① 覆蓋物盤點 —— 補 G-7 第 3 條「打開 viewport.png 用眼睛看」
 *    🔴 本機沒有視覺工具，但「沒工具」不等於「不能驗」（SOUL.md 第③步）：
 *       改成列出所有 position:fixed/sticky 且面積 > 2% 視窗的元素。
 *    ⚠️ _cb-shot-check-2026-10-10.py 對 mobile.png 報了兩個旗標
 *       （中央亮度差 +73.6、右下角高彩度 34.9%），而對 radix-input /
 *       vercel / primer / gov-uk 四張已知乾淨的圖全部放行 ⇒ **偵測器有鑑別力**
 *       ⇒ 那裡真的有東西。_cb-region 已查出右下角主色是 #0080f0（HeroUI 品牌藍）、
 *         中央是淺色元件預覽面板 ⇒ 像是第一方內容而非遮罩，本支做最終確認。
 *
 * ② 雙主題查證 —— theme-modes.json 說 dualTheme:false，但同一個檔案裡
 *    mechanism.classes = ["light","dark"]、prefersColorScheme:true，
 *    且 isDark:false 卻配底色 lab(1.54…)（＝近黑，對比 19.77）⇒ 自相矛盾。
 *    🔴 KNOWN-ISSUES 2026-10-02／10-03 明訂：**dualTheme:false 不可當成
 *       「這站是單一主題」的證據，一律自己用 CDP 兩輪量 computed**。
 *
 * ③ 本維度五軸的「活體」量測 —— bundle 的主張要靠這個，不靠 grep 靜態 CSS。
 *    🔴 grep 只證明「CSS 裡寫了這個宣告」，證明不了
 *       「它套在哪個元件上、算出什麼值、那個元件是不是真的可捲」。
 *       而本維度的核心正是後者：overscroll-behavior 寫在一個不可捲的元素上
 *       是**完全沒有效果**的（捲動鏈根本不經過它）。
 *    ⇒ 每個命中元素都要同時回報 scrollHeight/clientHeight，
 *      分出「真的在截斷捲動鏈」與「宣告了但沒作用」。
 *
 * 🔴 CDP 清理照 CLAUDE.md 紅線：#hook() 掛在 spawn 的下一行、close() 冪等、
 *    訊號 handler 自己 process.exit、拋棄式 profile 真的刪。
 *    （55 支 spawn Chrome 的 .mjs 曾因缺 exit handler 留下 75 個永生行程 / 10.7GB）
 *
 * 用法：node scripts/_cb-src-2026-10-10.mjs [--url <url>]
 * 輸出：scripts/_cb-src-2026-10-10.json
 */
import { spawn } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const argv = process.argv.slice(2);
const ui = argv.indexOf("--url");
const URL_TARGET = ui >= 0 && argv[ui + 1] ? argv[ui + 1] : "https://api.example.com/";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
   頁面內量測程式（在瀏覽器裡跑）
   ════════════════════════════════════════════════════════════════ */

/* ① 覆蓋物盤點：fixed/sticky 且面積 > 2% 視窗 */
const PROBE_OVERLAY = `(() => {
  const vw = innerWidth, vh = innerHeight, area = vw * vh;
  const out = [];
  for (const el of document.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    if (s.position !== "fixed" && s.position !== "sticky") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (s.display === "none" || s.visibility === "hidden" || +s.opacity < 0.05) continue;
    const pct = 100 * (r.width * r.height) / area;
    if (pct < 2) continue;
    out.push({
      tag: el.tagName.toLowerCase(),
      cls: (typeof el.className === "string" ? el.className : "").slice(0, 90),
      pos: s.position, z: s.zIndex, pct: +pct.toFixed(1),
      bg: s.backgroundColor, backdrop: s.backdropFilter,
      box: { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) },
      role: el.getAttribute("role"), ariaModal: el.getAttribute("aria-modal"),
      text: (el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 60),
    });
  }
  return out.sort((a, b) => b.pct - a.pct).slice(0, 14);
})()`;

/* ③ 五軸活體量測。🔴 每個命中元素都回報「是不是真的可捲」 */
const PROBE_AXES = `(() => {
  const PROPS = [
    "overscroll-behavior", "overscroll-behavior-x", "overscroll-behavior-y",
    "overflow-anchor", "scrollbar-gutter", "scrollbar-width", "scrollbar-color",
    "scroll-padding-top", "scroll-margin-top", "overflow-clip-margin",
    "overflow", "overflow-x", "overflow-y", "touch-action",
  ];
  /* 🔴 2026-10-10 當場修的量測器 bug（第一版把 121 個 svg/img 當成命中）：
   *    overflow-clip-margin 的初始值是 0px，**但對 replaced element（svg/img）
   *    UA 樣式表就是 content-box** ⇒ 第一版 DEFAULTS 寫 "0px" 讓每一個
   *    <svg>/<img> 都變成「非預設」⇒ 報 121 個命中、0 個可捲。
   *    ⚠️ 那個輸出看起來像「這站宣告了一堆但全沒效果」——
   *       一個**關於原站的錯誤結論**，而且數字很具體所以很有說服力（G-156）。
   *    ✅ 修法：overflow-clip-margin 從「邊界鍵」移除，它屬於 ⑤ 配套軸，
   *       而且只在非 replaced element 上才有意義。 */
  const DEFAULTS = {
    "overscroll-behavior": "auto", "overscroll-behavior-x": "auto",
    "overscroll-behavior-y": "auto", "overflow-anchor": "auto",
    "scrollbar-gutter": "auto", "scrollbar-width": "auto",
    "scrollbar-color": "auto", "scroll-padding-top": "auto",
    "scroll-margin-top": "0px", "overflow-clip-margin": "content-box",
    "overflow": "visible", "overflow-x": "visible", "overflow-y": "visible",
    "touch-action": "auto",
  };
  const rows = [];
  for (const el of document.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    const nonDefault = {};
    for (const p of PROPS) {
      const v = s.getPropertyValue(p).trim();
      if (v && v !== DEFAULTS[p]) nonDefault[p] = v;
    }
    /* 只收至少有一個「邊界類」屬性非預設的元素 */
    const boundaryKeys = Object.keys(nonDefault).filter((k) =>
      /^overscroll|^overflow-anchor$|^scrollbar-gutter$/.test(k));
    if (!boundaryKeys.length) continue;
    const r = el.getBoundingClientRect();
    rows.push({
      tag: el.tagName.toLowerCase(),
      cls: (typeof el.className === "string" ? el.className : "").slice(0, 80),
      props: nonDefault,
      /* 🔴 關鍵：宣告了但不可捲 ＝ 完全沒效果 */
      scrollable: {
        vScroll: el.scrollHeight > el.clientHeight + 1,
        hScroll: el.scrollWidth > el.clientWidth + 1,
        sh: el.scrollHeight, ch: el.clientHeight,
        sw: el.scrollWidth, cw: el.clientWidth,
      },
      box: { w: Math.round(r.width), h: Math.round(r.height) },
    });
  }
  /* 統計：同一組屬性值用在幾個元件 */
  const tally = {};
  for (const r of rows)
    for (const [k, v] of Object.entries(r.props)) {
      if (!/^overscroll|^overflow-anchor$|^scrollbar-gutter$/.test(k)) continue;
      tally[k + ": " + v] = (tally[k + ": " + v] || 0) + 1;
    }
  const eff = rows.filter((r) => r.scrollable.vScroll || r.scrollable.hScroll);
  return {
    total: rows.length,
    effective: eff.length,
    tally,
    rows: rows.slice(0, 40),
  };
})()`;

/* ② 主題量測：底色 / 文字色 / 關鍵 token */
const PROBE_THEME = `(() => {
  const b = getComputedStyle(document.body), h = getComputedStyle(document.documentElement);
  const g = (n) => h.getPropertyValue(n).trim() || b.getPropertyValue(n).trim();
  return {
    htmlClass: document.documentElement.className.slice(0, 120),
    htmlDataTheme: document.documentElement.getAttribute("data-theme"),
    colorScheme: h.colorScheme || b.colorScheme,
    bodyBg: b.backgroundColor, bodyColor: b.color,
    htmlBg: h.backgroundColor,
    tokens: {
      "--color-fd-background": g("--color-fd-background"),
      "--color-fd-foreground": g("--color-fd-foreground"),
      "--color-fd-card": g("--color-fd-card"),
      "--color-fd-border": g("--color-fd-border"),
      "--color-fd-muted": g("--color-fd-muted"),
    },
    prefersDarkMatches: matchMedia("(prefers-color-scheme: dark)").matches,
  };
})()`;

/* ════════════════════════════════════════════════════════════════ */
const out = { url: URL_TARGET, measuredAt: new Date().toISOString() };
const cdp = new CDP();
try {
  const browser = await cdp.launch();
  console.log("瀏覽器:", browser);
  await cdp.newPage();

  /* ── ② 兩輪主題：dark 與 light，各自量 computed ── */
  for (const scheme of ["dark", "light"]) {
    await cdp.s("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: scheme }],
    });
    await cdp.s("Page.navigate", { url: URL_TARGET });
    await sleep(5500);
    const t = await cdp.evaluate(PROBE_THEME);
    out["theme_" + scheme] = t;
    console.log(`\n── prefers-color-scheme: ${scheme} ──`);
    console.log(`   html.class = ${JSON.stringify(t.htmlClass)}  data-theme=${t.htmlDataTheme}`);
    console.log(`   body bg ${t.bodyBg} / color ${t.bodyColor}   color-scheme=${t.colorScheme}`);
    console.log(`   matchMedia(dark)=${t.prefersDarkMatches}  (🔴 要先確認模擬真的生效，G-71)`);
    for (const [k, v] of Object.entries(t.tokens)) if (v) console.log(`   ${k} = ${v}`);
  }

  const same = JSON.stringify(out.theme_dark.tokens) === JSON.stringify(out.theme_light.tokens) &&
               out.theme_dark.bodyBg === out.theme_light.bodyBg;
  out.dualThemeVerdict = same ? "single" : "dual";
  console.log(`\n🔴 雙主題判定：${same ? "單一主題（兩輪完全相同）" : "**雙主題**（兩輪 computed 不同）"}`);
  console.log(`   ⚠️ theme-modes.json 寫的是 dualTheme:false —— ${same ? "與本次量測一致" : "**與本次量測矛盾，以本次為準**"}`);

  /* ── ① 覆蓋物盤點（回到預設 dark，與 capture 同條件）── */
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await cdp.s("Page.navigate", { url: URL_TARGET });
  await sleep(5500);
  const ov = await cdp.evaluate(PROBE_OVERLAY);
  out.overlays = ov;
  console.log(`\n── ① 覆蓋物盤點（fixed/sticky 且面積 > 2% 視窗）：${ov.length} 個 ──`);
  for (const o of ov)
    console.log(`   ${String(o.pct).padStart(5)}%  ${o.pos.padEnd(6)} z=${String(o.z).padEnd(5)} ` +
                `<${o.tag}> bg=${o.bg} ${o.ariaModal ? "aria-modal=" + o.ariaModal + " " : ""}` +
                `${o.role ? "role=" + o.role + " " : ""}cls=${JSON.stringify(o.cls)} txt=${JSON.stringify(o.text)}`);
  const suspicious = ov.filter((o) => o.pct > 55 || o.ariaModal === "true" ||
                                      /dialog|alertdialog/.test(o.role || "") ||
                                      /cookie|consent|chat|intercom|drift/i.test(o.cls));
  out.suspiciousOverlays = suspicious;
  console.log(suspicious.length
    ? `   🔴 其中 ${suspicious.length} 個可疑（>55% 面積／aria-modal／dialog／第三方名稱）`
    : "   ✅ 沒有 modal／遮罩／聊天機器人（全部是 header/nav 類版面元素）");

  /* ── ③ 五軸活體量測 ── */
  const ax = await cdp.evaluate(PROBE_AXES);
  out.axes = ax;
  console.log(`\n── ③ 邊界屬性活體量測 ──`);
  console.log(`   有非預設邊界屬性的元素：${ax.total} 個，其中**真的可捲**：${ax.effective} 個`);
  console.log(`   🔴 不可捲的那 ${ax.total - ax.effective} 個等於宣告了沒效果（捲動鏈不經過它）`);
  console.log(`   值的分布（屬性: 值 → 幾個元素）：`);
  for (const [k, v] of Object.entries(ax.tally).sort((a, b) => b[1] - a[1]))
    console.log(`     ${String(v).padStart(3)} 個  ${k}`);
  console.log(`\n   前 14 個命中元素：`);
  for (const r of ax.rows.slice(0, 14)) {
    const sc = r.scrollable.vScroll ? "↕可捲" : (r.scrollable.hScroll ? "↔可捲" : "✗不可捲");
    console.log(`     ${sc}  <${r.tag}> ${JSON.stringify(r.cls)}`);
    console.log(`            ${JSON.stringify(r.props)}`);
    console.log(`            sh/ch=${r.scrollable.sh}/${r.scrollable.ch}  sw/cw=${r.scrollable.sw}/${r.scrollable.cw}`);
  }

  writeFileSync(ROOT + "/scripts/_cb-src-2026-10-10.json", JSON.stringify(out, null, 2));
  console.log("\n✔ 寫出 scripts/_cb-src-2026-10-10.json");
} finally {
  cdp.close();
}
