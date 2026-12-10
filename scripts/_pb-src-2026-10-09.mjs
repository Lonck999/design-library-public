#!/usr/bin/env node
/* 2026-10-09 原站實測：base-ui.com 的「能力分支是成對的」—— 開真瀏覽器量兩輪 computed
 *
 * ── 為什麼要這支（兩個獨立的理由）──
 *
 * ① 🔴 G-7：capture 的 sampleHealth 報「按鈕只抽到 2 個，但原始碼裡有 92 個線索」。
 *    preflight 判 △ 並明寫「可能是 Web Components / shadow DOM，真元件沒被抓到」。
 *    **不查就往下寫 DESIGN.md，等於拿 2 個樣本當整站的按鈕語言。**
 *    本支逐一量真實的按鈕類別（page.html 數出 125 個 <button>：
 *    TypeRefTrigger 57 / GhostButton 32 / pl-en TypeRefTrigger 22 / …），
 *    確認 capture 抽到的那 2 顆是不是代表性樣本、以及它們是不是第三方。
 *
 * ② 🔴 G-121：CSS 裡有那個特徵，不代表線上渲染得出來。
 *    靜態數 CSS 已經量到五組能力分支（見 README），但「數得到」與
 *    「切換裝置能力時真的變了」是兩件事 —— 必須在同一個瀏覽器裡
 *    切換觸控模擬、量同一個元素兩輪。
 *
 * 🔴 怎麼切換裝置能力（_ri-claims-2026-10-08.mjs 實測過的結論，不要重犯）：
 *    ❌ Emulation.setEmulatedMedia 的 features 對 hover / pointer **完全無效**
 *       （不報錯、值不變；它只吃 prefers-* 那類偏好特性）
 *    ✅ Emulation.setTouchEmulationEnabled 才是對的開關
 *    ⚠️ 每一輪都先斷言 matchMedia 的答案真的切過去了，否則兩輪量到同一件事，
 *       而「兩輪數值相同」會被讀成「這個站沒有分支」（G-71：量測沒跑會偽裝成判準不成立）
 *
 * ⚠️ 量的是**原站**，只當設計依據。bundle 能不能用要另外量 bundle 自己。
 *
 * 🔴 CDP 清理照 CLAUDE.md 紅線（55 支 spawn Chrome 的腳本曾全部沒有 exit handler，
 *    留下永生瀏覽器且完全靜默）：#hook() 掛在 spawn 的下一行、close() 冪等、
 *    訊號 handler 自己 process.exit、拋棄式 profile 真的刪。
 *
 * 用法：node scripts/_pb-src-2026-10-09.mjs
 * 退出碼：0 = 兩輪都量到且分支成立；1 = 有項目量不到或沒有分支
 */
import { spawn } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const URL_SRC = "https://api.example.com/react/components/select";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor() {
    this.id = 0; this.pending = new Map(); this.ws = null; this.proc = null;
    this.closed = false; this.hooked = false; this.profile = null;
  }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-pbsrc-${Date.now()}`;
    this.proc = spawn(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox",
      `--remote-debugging-port=${this.port}`, `--user-data-dir=${this.profile}`,
      "--no-first-run", "--disable-extensions", "--disable-sync",
      "--disable-features=Translate", "--mute-audio",
      "--window-size=1440,900", "about:blank",
    ], { stdio: "ignore", detached: true });
    this.#hook();                       /* 🔴 spawn 的下一行就掛，不可等啟動成功 */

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
  }
  #hook() {
    if (this.hooked) return;
    this.hooked = true;
    this.onExit = () => this.close();
    this.onSignal = (s) => { this.close(); process.exit(s === "SIGINT" ? 130 : 143); };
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
  /* 🔴 Browser 層的 socket 不吃 Page.* / Runtime.* —— 要先建 target 並 attach */
  async newPage() {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    this.sid = sessionId;
    await this.send("Page.enable", {}, sessionId);
    await this.send("Runtime.enable", {}, sessionId);
    await this.send("Log.enable", {}, sessionId).catch(() => {});
  }
  s(m, p = {}) { return this.send(m, p, this.sid); }
  async evaluate(expression) {
    const r = await this.s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || JSON.stringify(r.exceptionDetails).slice(0, 300));
    return r.result.value;
  }
  async goto(url) {
    await this.s("Page.navigate", { url });
    const t0 = Date.now();
    while (Date.now() - t0 < 45000) {
      const st = await this.evaluate("document.readyState").catch(() => null);
      if (st === "complete") break;
      await sleep(400);
    }
    await sleep(2500);               /* 字型與 CSS-in-JS 落地 */
  }
  close() {
    if (this.closed) return;         /* 🔴 冪等：exit / 訊號 / finally 都會叫它 */
    this.closed = true;
    try { this.ws?.close(); } catch {}
    try { process.kill(-this.proc.pid, "SIGKILL"); } catch { try { this.proc?.kill("SIGKILL"); } catch {} }
    if (this.profile?.startsWith("/tmp/")) {
      try { rmSync(this.profile, { recursive: true, force: true }); } catch {}
    }
    this.#unhook();
  }
}

/* ── 要量的東西 ──
 * ① 按鈕語言：逐一量 page.html 數出來的真實按鈕類別（回答 G-7 的問題）
 * ② 能力分支：
 *      .SelectItem / .MenuItem  (pointer: coarse)     字級 / 高度 / 格線
 *      demo 的 input            (any-pointer: coarse) 字級 / 行高
 *      捲動容器                  overscroll / touch-action / scrollbar
 *
 * 🔴 第一版有兩個「✗」，兩個都是**我的量測器壞掉，不是這個站沒有**（G-171）：
 *
 *    ① `.SelectItem` / `.MenuItem` 回報「找不到」——
 *       它們是**彈出層內的項目**，`aria-expanded="false"` 時根本不在 DOM 裡。
 *       page.html 裡那 56 個 `SelectItem` 全是 **API 參考區的錨點 id**
 *       （`id="SelectItem-label"`）與 `<code>` 區塊內的範例碼，
 *       `class="SelectItem"` 實際是 **0 個**（已 grep 確認）。
 *       🔴 這正是 G-34 的形狀：**字串比對整份 HTML ＝ 把內文當技術證據**。
 *       ✅ 修法：先點開 `button[aria-haspopup="listbox"].GhostButton`
 *          （站台自己的「Styling method」選單）與 `[aria-haspopup="menu"].GhostButton`
 *          （More actions），popup 渲染出來才量。
 *
 *    ② `input` 回報「找不到可見的 input」——
 *       這一頁的 12 個 `<input>` 全是 Base UI 的 `-hidden-input`
 *       （`clip-path: inset(50%)` / 1×1px 的無障礙鏡像欄位），**依定義不可見**。
 *       `(any-pointer: coarse)` 的那個分支在 `.css-modules_Input__*` 上，
 *       而那是**別的元件頁的 demo**（CSS 被 Next 打包進同一份而已）。
 *       ✅ 修法：多量一個 URL（number-field 頁）。
 *       ⚠️ 並且必須標明它是**demo 元件**不是站台 chrome ——
 *          兩者都是第一方（base-ui 自己寫的），但「設計系統在用」與
 *          「範例在用」是不同強度的證據（G-20 / G-88 的精神）。
 */
const PROBE = `(() => {
  const q = (s) => document.querySelector(s);
  const cs = (el) => el ? getComputedStyle(el) : null;
  const box = (el) => { const r = el.getBoundingClientRect(); return { w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };

  const mm = {
    hover:       matchMedia('(hover: hover)').matches ? 'hover' : 'none',
    notHover:    matchMedia('not (hover: hover)').matches,
    pointer:     ['fine','coarse','none'].find(v => matchMedia('(pointer: '+v+')').matches) || '?',
    anyPointer:  ['fine','coarse','none'].find(v => matchMedia('(any-pointer: '+v+')').matches) || '?',
    anyHover:    matchMedia('(any-hover: hover)').matches ? 'hover' : 'none',
    vw: innerWidth, vh: innerHeight,
  };

  /* ① 按鈕語言 —— 逐一量真實類別（不靠 capture 的去重樣本） */
  const BTN_CLS = ['GhostButton','TypeRefTrigger','SearchTrigger','DemoCollapseButton','SideNavLink','DemoTab'];
  const buttons = {};
  for (const c of BTN_CLS) {
    const els = [...document.querySelectorAll('.' + c)].filter(e => {
      const r = e.getBoundingClientRect();
      return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden';
    });
    if (!els.length) { buttons[c] = { count: document.querySelectorAll('.' + c).length, visible: 0 }; continue; }
    const s = cs(els[0]);
    buttons[c] = {
      count: document.querySelectorAll('.' + c).length,
      visible: els.length,
      bg: s.backgroundColor, color: s.color, radius: s.borderRadius,
      padding: s.padding, fontSize: s.fontSize, fontWeight: s.fontWeight,
      border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor,
      userSelect: s.userSelect,
      tapHighlight: s.webkitTapHighlightColor || null,
      height: box(els[0]).h,
    };
  }

  /* ② 能力分支
     🔴 item 必須記下它實際是哪一個 class —— 兩輪比對前要斷言是同一個元件，
        否則「.SelectItem vs .MenuItem」的差異會被讀成「能力分支」（見上方 OPEN_POPUP 註解）。 */
  const itemEl = q('.SelectItem') || q('.MenuItem');
  /* 🔴 只收「真的可見且有尺寸」的 input —— 本站 12 個 <input> 全是 1×1px 的
        -hidden-input（無障礙鏡像欄位），把它們算進來會量到 0×0 的東西 */
  const inp  = [...document.querySelectorAll('input')]
                 .find(e => { const r = e.getBoundingClientRect();
                              return r.width > 40 && r.height > 12 &&
                                     !/hidden-input/.test(e.id || ''); }) || null;

  const scrollers = [];
  for (const sel of ['.DemoPlayground','.CodeBlockPanel','.AccordionScrollableInner','.TableCellInner','.SearchScrollAreaViewport']) {
    const e = q(sel); if (!e) continue;
    const s = cs(e);
    scrollers.push({ sel,
      overscrollX: s.overscrollBehaviorX, overscrollY: s.overscrollBehaviorY,
      touchAction: s.touchAction, scrollbarWidth: s.scrollbarWidth, scrollbarGutter: s.scrollbarGutter });
  }

  return {
    mm,
    buttons,
    item: itemEl ? {
      /* 🔴 kind 讓兩輪可以斷言「量的是同一個元件」 */
      kind: itemEl.classList.contains('SelectItem') ? 'SelectItem' : 'MenuItem',
      sel: String(itemEl.className), fontSize: cs(itemEl).fontSize, height: box(itemEl).h,
      grid: cs(itemEl).gridTemplateColumns, display: cs(itemEl).display, lineHeight: cs(itemEl).lineHeight,
    } : null,
    input: inp ? {
      cls: String(inp.className) || '(none)', fontSize: cs(inp).fontSize,
      lineHeight: cs(inp).lineHeight, height: box(inp).h,
    } : null,
    htmlTap: cs(document.documentElement).webkitTapHighlightColor || null,
    bodyTouchAction: cs(document.body).touchAction,
    scrollers,
  };
})()`;

const FAIL = [];
const fail = (m) => { FAIL.push(m); console.log("  ✗ " + m); };
const ok = (m) => console.log("  ✓ " + m);

/* 🔴 把站台自己的彈出選單點開 —— 不開的話 .SelectItem / .MenuItem 不在 DOM 裡。
      回傳實際開了幾個，讓「沒開成功」與「開了但沒有分支」分得出來（G-9 / G-71）。

   🔴 必須**指定要開哪一個**，不可以「哪個開得起來就用哪個」：
      第一版寫成依序點 listbox 與 menu、誰先出項目就 break ——
      結果輪 A 開到 `.SelectItem`（grid 版面）、輪 B 開到 `.MenuItem`（flex 版面），
      於是「格線 A: 10px 16px 6px 78.9px 28px → B: none」被我讀成
      **「格線重分配」**，而真相是**兩輪量的是不同元件**。
      ⚠️ 更危險的是字級與高度那兩條**剛好是對的**（13→15px / 28→36px，
         因為 .SelectItem 與 .MenuItem 在 (pointer:coarse) 下的規則一樣），
      所以三條斷言裡有兩條真、一條假，**整體看起來完全正常**（G-54 同形：
      「格式不一致」會偽裝成「數值有偏差」，這裡是反向 —— 元件不一致偽裝成版面差異）。 */
const OPEN_POPUP = (which) => `(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const sel = ${JSON.stringify(which)} === 'listbox'
    ? 'button.GhostButton[aria-haspopup="listbox"]'
    : 'button.GhostButton[aria-haspopup="menu"]';
  const b = document.querySelector(sel);
  if (!b) return { which: ${JSON.stringify(which)}, clicked: 0, closedFirst: false, selectItems: 0, menuItems: 0, popups: 0 };

  /* 🔴 先關掉上一輪留著的彈出層 —— 觸發器是 toggle，
        不先關的話第二輪的 click 會把它**關掉**而不是打開
        （實測：輪 A selectItems=2、輪 B=0，而輪 B 的 clicked 仍然是 1
         ⇒ 看起來像「觸控下沒有這個元件」，實際是我自己關掉的）。
     ⚠️ 這與 G-171 同形：量測器的操作順序錯了，症狀長得像「站台沒有」。 */
  let closedFirst = false;
  if (b.getAttribute('aria-expanded') === 'true') {
    document.activeElement?.dispatchEvent?.(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(600);
    closedFirst = true;
  }

  b.click();
  await sleep(1200);
  return {
    which: ${JSON.stringify(which)},
    clicked: 1,
    closedFirst,
    expanded: b.getAttribute('aria-expanded'),
    selectItems: document.querySelectorAll('.SelectItem').length,
    menuItems: document.querySelectorAll('.MenuItem').length,
    popups: document.querySelectorAll('.SelectPopup, .MenuPopup').length,
  };
})()`;

const cdp = new CDP();
try {
  await cdp.launch();
  await cdp.newPage();
  console.log(`原站：${URL_SRC}\n`);
  await cdp.goto(URL_SRC);

  /* ── 輪 A：桌機（無觸控模擬）── */
  console.log("── 輪 A：桌機（無觸控模擬）──");
  await cdp.s("Emulation.setTouchEmulationEnabled", { enabled: false });
  await sleep(600);
  const openA = await cdp.evaluate(OPEN_POPUP("listbox"));
  console.log("  開彈出層：", JSON.stringify(openA));
  const A = await cdp.evaluate(PROBE);
  console.log("  matchMedia:", JSON.stringify(A.mm));
  if (A.mm.hover !== "hover" || A.mm.pointer !== "fine") {
    fail(`輪 A 的能力不是桌機（hover=${A.mm.hover} pointer=${A.mm.pointer}）—— 兩輪可能量到同一件事`);
  } else ok("輪 A 模擬生效：hover=hover / pointer=fine");

  /* ── 輪 B：觸控 ──
     ⚠️ 切換觸控模擬後要**重新開彈出層** —— 切換會讓既有的 popup 關掉，
        而「popup 不在了」會讓第二輪量到 null，看起來像「觸控下沒有這個元件」。 */
  console.log("\n── 輪 B：觸控模擬 ──");
  await cdp.s("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await sleep(600);
  const openB = await cdp.evaluate(OPEN_POPUP("listbox"));
  console.log("  開彈出層：", JSON.stringify(openB));
  const B = await cdp.evaluate(PROBE);
  console.log("  matchMedia:", JSON.stringify(B.mm));
  if (B.mm.hover !== "none" || B.mm.pointer !== "coarse") {
    fail(`輪 B 的能力沒切成觸控（hover=${B.mm.hover} pointer=${B.mm.pointer}）`);
  } else ok("輪 B 模擬生效：hover=none / pointer=coarse");

  /* 🔴 前置斷言：兩輪都必須真的有彈出項目，而且是**同一種**項目，
        否則分支 1 的差異可能來自「量到不同元件」而不是能力查詢（G-171 + 本支註解的教訓） */
  if (!openA.selectItems || !openB.selectItems) {
    fail(`listbox 彈出層沒開成功（A=${openA.selectItems} 項 / B=${openB.selectItems} 項）` +
         ` —— 分支 1 量不到是操作問題，不是站台沒有`);
  } else ok(`兩輪都開到 .SelectItem（A=${openA.selectItems} / B=${openB.selectItems}）`);

  if (A.item && B.item && A.item.kind !== B.item.kind) {
    fail(`兩輪量到不同元件（A=${A.item.kind} / B=${B.item.kind}）—— 差異不可歸因於能力查詢`);
  } else if (A.item && B.item) ok(`兩輪量的是同一種元件：${A.item.kind}`);

  /* 🔴 視窗寬度必須兩輪相同 —— 否則「變大了」可能只是 RWD（_ri-claims 主張②的教訓） */
  if (A.mm.vw !== B.mm.vw) fail(`視窗寬度兩輪不同（${A.mm.vw} vs ${B.mm.vw}）—— 證據會被 RWD 污染`);
  else ok(`視窗寬度兩輪相同：${A.mm.vw}px（所以差異只能來自能力查詢）`);

  /* ══ ① 按鈕語言（回答 G-7 的 sampleHealth 警告）══ */
  console.log("\n══ ① 按鈕語言：逐一量真實類別 ══");
  for (const [c, v] of Object.entries(A.buttons)) {
    if (!v.visible) { console.log(`  ${c.padEnd(20)} ${v.count} 個，但可見 0（在收合的選單內）`); continue; }
    console.log(`  ${c.padEnd(20)} ${String(v.count).padStart(3)} 個 / 可見 ${v.visible}` +
      `  bg=${v.bg}  radius=${v.radius}  pad=${v.padding}  ${v.fontSize}/${v.fontWeight}  h=${v.height}px`);
  }

  /* ══ ② 能力分支 ══ */
  console.log("\n══ ② 能力分支：同一個元素量兩輪 ══");

  // 分支 1：.SelectItem 在 (pointer: coarse) 下換字級 + 高度 + 格線
  if (!A.item || !B.item) fail("找不到 .SelectItem —— 分支 1 量不到");
  else {
    console.log(`  ${A.item.kind}  字級 ${A.item.fontSize} → ${B.item.fontSize}` +
                `   高度 ${A.item.height}px → ${B.item.height}px   display ${A.item.display}/${B.item.display}`);
    console.log(`               格線 A: ${A.item.grid}`);
    console.log(`               格線 B: ${B.item.grid}`);
    if (A.item.fontSize === B.item.fontSize) fail("分支 1：字級兩輪相同 —— (pointer:coarse) 沒生效");
    else ok(`分支 1 字級真的換了：${A.item.fontSize} → ${B.item.fontSize}`);
    if (A.item.height === B.item.height) fail("分支 1：高度兩輪相同");
    else ok(`分支 1 高度真的換了：${A.item.height}px → ${B.item.height}px`);
    /* 🔴 格線這一條才是本份與 radix-input 的分界：不是「放大」，是**版面重分配**。
       ⚠️ 必須先確認兩輪 display 都是 grid —— 否則 `none` 可能只是因為
          那一輪量到的是 flex 元件（第一版就是這樣得出假的「重分配」結論）。 */
    if (A.item.display !== "grid" || B.item.display !== "grid") {
      fail(`分支 1：有一輪不是 grid（A=${A.item.display} / B=${B.item.display}）—— 格線比對不成立`);
    } else if (A.item.grid === B.item.grid) {
      fail("分支 1：格線兩輪相同 —— 那就只是放大，不是版面重分配");
    } else ok(`分支 1 格線真的重分配了（兩輪皆 grid，值不同）`);
  }

  /* 分支 2 不在這一頁量 —— 見下方 ③（這頁的 input 全是 1×1px 的無障礙鏡像欄位） */
  if (A.input) console.log(`  （本頁 input: ${A.input.cls.slice(0, 32)} ${A.input.fontSize}，僅供參考）`);

  // 分支 3：捲動容器的手勢授權
  console.log("\n  捲動容器（overscroll / touch-action / scrollbar）：");
  for (const s of A.scrollers) {
    console.log(`    ${s.sel.padEnd(28)} overscroll=${s.overscrollX}/${s.overscrollY}` +
                `  touch-action=${s.touchAction}  scrollbar-width=${s.scrollbarWidth}  gutter=${s.scrollbarGutter}`);
  }
  if (!A.scrollers.length) fail("一個捲動容器都量不到");
  else {
    const contained = A.scrollers.filter((s) => /contain/.test(s.overscrollX + s.overscrollY));
    if (!contained.length) fail("沒有任何容器 overscroll-behavior: contain —— 靜態 CSS 數到 10 處但線上量不到（G-121）");
    else ok(`${contained.length}/${A.scrollers.length} 個容器真的 overscroll-behavior: contain`);
    /* 🔴 反向斷言：body 的 touch-action 必須是 auto —— 整頁攔手勢正是本份要反對的做法 */
    if (A.bodyTouchAction !== "auto") fail(`body 的 touch-action 是 ${A.bodyTouchAction}（不是 auto）—— 原站整頁攔手勢`);
    else ok("body 的 touch-action 是 auto（手勢只在該攔的容器上攔）");
    /* 🔴 scrollbar-gutter 誠實記錄：原站 0 處（radix-input 有 2 處），這是本份的空洞 */
    const gut = A.scrollers.filter((s) => s.scrollbarGutter && s.scrollbarGutter !== "auto");
    console.log(`    → scrollbar-gutter 非 auto 的容器：${gut.length} 個` +
                (gut.length ? "" : "  ⚠ 原站 0 處，本維度第 1 份 radix-input 有 2 處 —— 誠實記為本份的空洞"));
  }

  console.log(`\n  tap-highlight  html=${A.htmlTap}`);

  /* ══ ③ 分支 2 的 input 要換頁量 ══
     🔴 select 頁的 12 個 <input> 全是 1×1px 的 -hidden-input（無障礙鏡像欄位），
        依定義量不到 —— 那是**我選錯頁**，不是這個站沒有這個分支。
     ⚠️ number-field 頁的 input 是 **demo 元件**（.css-modules_Input__*），
        不是站台 chrome。兩者都是第一方，但要標明證據強度不同。 */
  console.log("\n══ ③ (any-pointer: coarse) 的 input 分支：換頁量 ══");
  const URL_INPUT = "https://api.example.com/react/components/number-field";
  await cdp.goto(URL_INPUT);
  console.log(`  ${URL_INPUT}`);

  await cdp.s("Emulation.setTouchEmulationEnabled", { enabled: false });
  await sleep(700);
  const A2 = await cdp.evaluate(PROBE);
  await cdp.s("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await sleep(700);
  const B2 = await cdp.evaluate(PROBE);

  if (A2.mm.pointer !== "fine" || B2.mm.pointer !== "coarse") {
    fail(`分支 2：換頁後模擬沒切好（A2=${A2.mm.anyPointer} / B2=${B2.mm.anyPointer}）`);
  } else ok(`分支 2 模擬生效：any-pointer ${A2.mm.anyPointer} → ${B2.mm.anyPointer}`);

  if (A2.mm.vw !== B2.mm.vw) fail(`分支 2：視窗寬度兩輪不同（${A2.mm.vw} vs ${B2.mm.vw}）`);
  else ok(`分支 2 視窗寬度兩輪相同：${A2.mm.vw}px`);

  if (!A2.input || !B2.input) {
    fail(`分支 2：number-field 頁也量不到可見 input（A2=${!!A2.input} B2=${!!B2.input}）`);
  } else {
    console.log(`  input(${A2.input.cls.slice(0, 32)})  字級 ${A2.input.fontSize} → ${B2.input.fontSize}` +
                `   行高 ${A2.input.lineHeight} → ${B2.input.lineHeight}  高 ${A2.input.height}px → ${B2.input.height}px`);
    if (A2.input.fontSize === B2.input.fontSize) {
      fail(`分支 2：input 字級兩輪相同（${A2.input.fontSize}）—— (any-pointer:coarse) 沒生效`);
    } else ok(`分支 2 input 字級真的換了：${A2.input.fontSize} → ${B2.input.fontSize}`);
    /* 🔴 反向斷言：觸控輪必須 ≥16px，否則 iOS Safari 仍會自動縮放整頁 ——
          那正是這個分支存在的理由。只驗「有變」不驗「變到夠」等於沒驗到重點。 */
    const px = parseFloat(B2.input.fontSize);
    if (!(px >= 16)) fail(`分支 2：觸控輪 input 只有 ${px}px（<16px，iOS Safari 仍會自動縮放）`);
    else ok(`分支 2 觸控輪 input ${px}px ≥ 16px（iOS Safari 不會自動縮放）`);
  }

  const outPath = resolve(ROOT, "scripts/_pb-src-2026-10-09.json");
  writeFileSync(outPath, JSON.stringify({
    urls: { chrome: URL_SRC, input: URL_INPUT },
    measuredAt: new Date().toISOString(),
    openA, openB, A, B, A2, B2, fail: FAIL,
  }, null, 2));
  console.log(`\n量測結果已存檔（G-64：不要只印在 stdout）：${outPath}`);
} finally {
  cdp.close();
}

console.log("\n" + "#".repeat(70));
if (FAIL.length) {
  console.log(`✗ ${FAIL.length} 項不成立：`);
  FAIL.forEach((f) => console.log("   · " + f));
  process.exit(1);
}
console.log("✓ 兩輪皆量到，三組能力分支全部成立");
