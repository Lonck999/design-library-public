#!/usr/bin/env node
/* 2026-10-09 主張驗證：pointer-branch 的六條主張，用真瀏覽器量 bundle 自己
 *
 * ── 為什麼要這支（G-23：沒有現成工具驗這個維度的核心主張）──
 *    verify.mjs / audit-render.mjs 驗的是「內部一致」（G-7），
 *    沒有任何一關問「(hover: hover) 下與 not (hover: hover) 下真的走不同路徑嗎」。
 *    而本 bundle 的識別度**在一般瀏覽下完全看不見** ——
 *    桌機看到一套、觸控看到另一套，截圖比對與目視都抓不到差異。
 *
 * 🔴 本份與第 1 份（radix-input）的主張形狀不同，所以不能照抄它的斷言：
 *      radix-input 驗的是「token 的值變了」（lift 1px → 0px）
 *      本份驗的是「**走了另一條路徑**」—— hover 那條消失、active 那條出現
 *    ⚠️ 兩者的失敗模式完全不同：第 1 份的失敗是「效果還在」，
 *       本份的失敗是「**只有一條路徑**」（hover 不能用時什麼都沒有）。
 *       ⇒ 每一條都必須有**兩個方向**的斷言，只驗一邊會讓
 *         「永遠走 hover 那條」整組通過。
 *
 * 🔴 怎麼切換裝置能力（_ri-claims-2026-10-08.mjs 實測過的結論，不要重犯）：
 *    ❌ Emulation.setEmulatedMedia 的 features 對 hover / pointer **完全無效**
 *       （不報錯、值不變；它只吃 prefers-* 那類偏好特性）
 *    ✅ Emulation.setTouchEmulationEnabled 才是對的開關
 *    ⚠️ 每一輪都先斷言 matchMedia 的答案真的切過去了（G-71）
 *
 * ⚠️ 量的是 bundle 自己的 examples 頁，不是原站 ——
 *    原站的值只當設計依據（那部分在 _pb-src-2026-10-09.mjs）。
 *
 * 🔴 CDP 清理照 CLAUDE.md 紅線：#hook() 掛在 spawn 的下一行、close() 冪等、
 *    訊號 handler 自己 process.exit、拋棄式 profile 真的刪。
 *
 * 用法：node scripts/_pb-claims-2026-10-09.mjs [--bundle <slug>]
 * 退出碼：0 = 全部成立；1 = 有主張不成立（印出哪一條）
 */
import { spawn } from "node:child_process";
import { inflateSync } from "node:zlib";
import { readFileSync, existsSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const argv = process.argv.slice(2);
const bi = argv.indexOf("--bundle");
const SLUG = bi >= 0 && argv[bi + 1] && !argv[bi + 1].startsWith("--") ? argv[bi + 1] : "pointer-branch";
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

/* ══════════════════════════════════════════════════════════════
   🔴 怎麼切換「裝置能力」—— 第一版用錯了 API，觀察後才找到對的
   ══════════════════════════════════════════════════════════════
   ❌ `Emulation.setEmulatedMedia({features:[{name:'hover',value:'none'}]})`
      **對 hover / pointer 完全無效**（不報錯、不擲出，值一點都沒變）。
      它只吃 prefers-* 那類「偏好」特性。
      ⚠️ 實測：設定前後 matchMedia 的四個答案一模一樣。

   ✅ `Emulation.setTouchEmulationEnabled` 才是對的開關。實測四組組合：
      | 組合 | hover | pointer | any-pointer |
      |---|---|---|---|
      | A 預設（桌機）           | hover | fine   | fine   |
      | B 觸控 ＋ mobile:false   | none  | coarse | coarse |
      | C 觸控 ＋ mobile:true    | none  | coarse | coarse |
      | D 無觸控 ＋ mobile:true  | hover | fine   | fine   |

   🔴 結論一：決定這四個值的是**觸控模擬**，不是 mobile 旗標、不是視窗尺寸
      （B 與 C 相同、A 與 D 相同 ⇒ mobile 與尺寸對能力查詢毫無影響）。
      ⚠️ 這本身就佐證了本 bundle 的主張：**視窗寬度與輸入方式無關**。

   🔴 結論二（工具限制，G-68）：**「混合裝置」在 headless 下模擬不出來** ——
      觸控模擬是整組切換的，沒有辦法做出
      `pointer: fine` ＋ `any-pointer: coarse` 這個組合（B 列顯示兩者同時變 coarse）。
      ⇒ 主張 3 無法用行為驗證，只能驗「規則存在且瀏覽器解析得了」，
         並且**必須在輸出裡標明它是哪一種驗證**（見主張 3 的實作）。
   ══════════════════════════════════════════════════════════════ */

/* 裝置能力：true = 觸控（hover:none / pointer:coarse），false = 桌機
   ⚠️ maxTouchPoints 必須 1~16，**關閉時不可傳 0**（CDP 回
      `Touch points must be between 1 and 16` 並擲出）—— 關閉時整個欄位不要傳。 */
const asTouch = async (cdp, on) => {
  await cdp.s("Emulation.setTouchEmulationEnabled",
    on ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  /* 🔴 視窗尺寸兩輪保持一致 —— 否則高度變化可能是 RWD 造成的，主張 2 就失去鑑別力 */
  await cdp.s("Emulation.setDeviceMetricsOverride",
    { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
};

/* 偏好特性（prefers-*）用 setEmulatedMedia —— 這些它是支援的 */
const prefs = (cdp, feats) =>
  cdp.s("Emulation.setEmulatedMedia", {
    features: Object.entries(feats).map(([name, value]) => ({ name, value })),
  });

/* ══════════════════════════════════════════════════════════════
   共用的 CSSOM 走訪器
   🔴 G-47 / G-146：必須遞迴進 @import 的子表。
      本 bundle 的 styles.css **只有五條 @import**，真正的規則全在子表裡
      —— 不遞迴的話任何計數都是 0，而那會被誤讀成「規則不存在」。
   ⚠️ cssRules 在跨來源時會擲 SecurityError，被吞掉就變成
      「這張表沒有規則」（G-98）—— 所以錯誤要收集起來回報，不可靜默。
   ══════════════════════════════════════════════════════════════ */
const WALK = `
  const _out = { sheets: 0, errs: [] };
  const _walkSheet = (sheet, depth, fn) => {
    if (depth > 6) return;
    _out.sheets++;
    let rules;
    try { rules = sheet.cssRules; }
    catch (e) { _out.errs.push((sheet.href || '(inline)') + ': ' + e.name); return; }
    _walkRules(rules, depth, fn);
  };
  const _walkRules = (list, depth, fn) => {
    for (const r of list) {
      if (r.styleSheet) { _walkSheet(r.styleSheet, depth + 1, fn); continue; }
      fn(r, depth);
      if (r.cssRules) _walkRules(r.cssRules, depth, fn);
    }
  };
  const _walkAll = (fn) => { for (const s of document.styleSheets) _walkSheet(s, 0, fn); return _out; };
`;

/* ══════════════════════════════════════════════════════════════
   🔴 為什麼要讀真實畫素，而不是 getComputedStyle
   ══════════════════════════════════════════════════════════════
   本份的主張是「`:hover` 與 `:active` 走不同路徑」，所以必須在
   **偽類生效時**量底色。而兩種取得偽類狀態的方法都有問題：

   ❌ `Runtime.dispatchMouseEvent` 移到元素上 ——
      headless 下不一定產生 `:hover`（實測不穩）
   ❌ `CSS.forcePseudoState` ＋ `getComputedStyle` ——
      🔴 **forcePseudoState 只影響算繪，不影響 `getComputedStyle`**
         （實測：強制 hover 後 `getComputedStyle().backgroundColor`
          仍然回 `rgba(0,0,0,0)`，而畫面上底色真的變了）
      ⚠️ 這個組合的失敗方式**完全靜默**：它回一個合法的顏色值，
         只是那個值是未套用偽類的。第一版就是這樣，六條主張掉了五條，
         而錯誤訊息長得像「分支沒生效」（G-171 的形狀）。

   ✅ `CSS.forcePseudoState` ＋ `Page.captureScreenshot` 讀畫素 ——
      G-111：量測的最終真相是**算繪畫素**，不是 computed style。
      實測三態：基線 rgb(0,0,0) → hover rgb(33,33,33) → active rgb(41,41,41)，
      分別對上 `--pb-c1: #212121` 與 `--pb-c2: #292929`。

   ⚠️ 另一個發現：`CSS.getMatchedStylesForNode` 回報「含 hover 的規則 0 條」——
      那也不可當證據，因為它不列 `@media` 內巢狀 `&:hover` 的規則。
   ══════════════════════════════════════════════════════════════ */

/* 讀 PNG 第一條掃描線的第一個畫素。
   🔴 不必實作反濾波：第一條掃描線的第一個畫素對五種 filter 都等於原始值
      （None 直接是；Sub 的 a=0；Up 的 b=0；Average 的 (a+b)/2=0；
       Paeth 的 a=b=c=0 ⇒ 預測值 0）。
   ⚠️ 但 filter 與 colorType 要一起回報 —— 否則「量到的是什麼」無從判斷。 */
function firstPixel(b64) {
  const buf = Buffer.from(b64, "base64");
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("不是 PNG");
  let off = 8, w = 0, h = 0, bitDepth = 0, colorType = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  if (bitDepth !== 8) throw new Error(`bitDepth=${bitDepth}（只支援 8）`);
  const ch = ({ 0: 1, 2: 3, 4: 2, 6: 4 })[colorType];
  if (!ch) throw new Error(`colorType=${colorType}`);
  const raw = inflateSync(Buffer.concat(idat));
  const filter = raw[0];
  const p = raw.subarray(1, 1 + ch);
  const rgb = ch >= 3 ? { r: p[0], g: p[1], b: p[2] } : { r: p[0], g: p[0], b: p[0] };
  return { ...rgb, w, h, colorType, filter, css: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` };
}

/* 強制偽類後讀元素中央的畫素。
   ⚠️ 取樣點往內縮 3px 並只取 2×2 —— 避開邊框與圓角的反鋸齒。 */
async function pixelOf(cdp, selector, states) {
  const { root } = await cdp.s("DOM.getDocument", { depth: -1 });
  const { nodeId } = await cdp.s("DOM.querySelector", { nodeId: root.nodeId, selector });
  if (!nodeId) throw new Error(`找不到 ${selector}`);
  await cdp.s("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: states });
  await sleep(320);   /* 讓 transition 跑完（本 bundle 最長 75ms + 25ms delay） */
  const box = await cdp.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  })()`);
  if (!box || box.w < 10 || box.h < 10) throw new Error(`${selector} 尺寸太小無法取樣：${JSON.stringify(box)}`);
  const shot = await cdp.s("Page.captureScreenshot", {
    format: "png", clip: { x: box.x + 3, y: box.y + 3, width: 2, height: 2, scale: 1 },
  });
  const px = firstPixel(shot.data);
  await cdp.s("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
  return { ...px, box };
}

const CLAIMS = [
  {
    id: 1,
    name: "hover 的視覺回饋只存在於能 hover 的裝置，而且不能 hover 時**換成 active**",
    why: "觸控裝置上 :hover 會黏住（點一下樣式留著不走）。但只是「拿掉 hover」會讓透明底按鈕在觸控上完全沒有按壓回饋 —— 必須換一條路徑",
    async run(cdp) {
      /* 🔴 讀真實畫素，不讀 getComputedStyle —— 理由見上方長註解（G-111） */
      const SEL = ".pb-btn:not(.pb-btn--solid):not([disabled])";
      const mm = `(() => ({
        canHover: matchMedia('(hover: hover)').matches,
        notHover: matchMedia('not (hover: hover)').matches,
        vw: innerWidth,
      }))()`;

      await asTouch(cdp, false);
      const desk = await cdp.evaluate(mm);
      const dBase   = await pixelOf(cdp, SEL, []);
      const dHover  = await pixelOf(cdp, SEL, ["hover"]);
      const dActive = await pixelOf(cdp, SEL, ["hover", "active"]);

      await asTouch(cdp, true);
      const touch = await cdp.evaluate(mm);
      const tBase   = await pixelOf(cdp, SEL, []);
      const tHover  = await pixelOf(cdp, SEL, ["hover"]);
      const tActive = await pixelOf(cdp, SEL, ["active"]);

      /* ① 能力切換真的生效（G-71） */
      if (desk.canHover !== true || touch.canHover !== false)
        return { ok: false, detail: `能力切換沒生效：桌機輪 (hover:hover)=${desk.canHover}、觸控輪=${touch.canHover}` };
      if (touch.notHover !== true)
        return { ok: false, detail: `觸控輪 not (hover:hover)=${touch.notHover}，應為 true` };
      /* ② 視窗寬度兩輪相同 ⇒ 差異不可能來自 RWD */
      if (desk.vw !== touch.vw)
        return { ok: false, detail: `視窗寬度兩輪不同（${desk.vw} vs ${touch.vw}）` };
      /* ③ 兩輪的基線必須相同 —— 否則比較的不是同一個起點 */
      if (dBase.css !== tBase.css)
        return { ok: false, detail: `兩輪基線底色不同（桌機 ${dBase.css} / 觸控 ${tBase.css}）—— 比較的不是同一個起點` };

      /* ④ 桌機：hover 要有變化（基線 → c1） */
      if (dHover.css === dBase.css)
        return { ok: false, detail: `桌機強制 :hover 底色沒變（都是 ${dBase.css}）—— (hover:hover) 分支沒生效` };
      /* ⑤ 桌機：active 必須比 hover 更重，不是同一個值（兩段式沒退化成一段） */
      if (dActive.css === dHover.css)
        return { ok: false, detail: `桌機 active(${dActive.css}) 與 hover(${dHover.css}) 相同 —— 兩段式回饋退化成一段` };

      /* ⑥ 🔴 觸控：強制 hover 必須**完全沒有作用**（「不會黏住」的證據） */
      if (tHover.css !== tBase.css)
        return { ok: false, detail: `觸控下強制 :hover 仍改變底色（${tBase.css} → ${tHover.css}）—— hover 樣式沒被關進能力查詢，會黏住` };
      /* ⑦ 🔴 觸控：active 必須有作用（「換了路徑」的證據，不是「少給效果」） */
      if (tActive.css === tBase.css)
        return { ok: false, detail: `觸控下 :active 也沒有回饋（都是 ${tBase.css}）—— 這是「拿掉 hover」不是「換路徑」，透明底按鈕在觸控上等於沒有回饋` };
      /* ⑧ 🔴 觸控的 active 必須用「重」那階，不是桌機 hover 的「輕」那階 */
      if (tActive.css === dHover.css)
        return { ok: false, detail: `觸控 active 用的是桌機 hover 的那階（${tActive.css}）—— 手指會遮住元件，輕的那階看不見` };
      if (tActive.css !== dActive.css)
        return { ok: false, detail: `觸控 active(${tActive.css}) 與桌機 active(${dActive.css}) 不同 —— 兩條路徑的終點應是同一個「重」階` };

      return { ok: true, detail:
        `桌機：基線 ${dBase.css} → hover ${dHover.css} → active ${dActive.css}（兩段式）；` +
        `觸控：強制 hover 無作用（仍 ${tHover.css}）、active ${tActive.css}（直接給重的那階）；` +
        `視窗兩輪皆 ${desk.vw}px、畫素取樣 ${dBase.w}×${dBase.h} colorType=${dBase.colorType}` };
    },
  },

  {
    id: 2,
    name: "命中區與列表格線由指標精度決定，而且格線是**重新分配**不是等比放大",
    why: "粗指標（手指）要更大的命中區；但把整列等比放大只是變大，原站實際做的是把空間從裝飾欄挪給命中與文字",
    async run(cdp) {
      const probe = `(() => {
        const btn  = document.querySelector('.pb-btn:not(.pb-btn--solid):not([disabled])');
        const item = document.querySelector('.pb-item');
        if (!btn || !item) return { err: 'no .pb-btn / .pb-item' };
        const bs = getComputedStyle(btn), is = getComputedStyle(item);
        return {
          coarse: matchMedia('(pointer: coarse)').matches,
          fine:   matchMedia('(pointer: fine)').matches,
          btnMinH: bs.minHeight,
          btnH: Math.round(btn.getBoundingClientRect().height * 100) / 100,
          itemMinH: is.minHeight,
          itemH: Math.round(item.getBoundingClientRect().height * 100) / 100,
          itemFont: is.fontSize,
          itemDisplay: is.display,
          itemGrid: is.gridTemplateColumns,
          vw: innerWidth,
        };
      })()`;
      await asTouch(cdp, false);
      const f = await cdp.evaluate(probe);
      await asTouch(cdp, true);
      const c = await cdp.evaluate(probe);
      if (f.err || c.err) return { ok: false, detail: f.err || c.err };

      if (f.fine !== true || c.coarse !== true)
        return { ok: false, detail: `pointer 切換沒生效：細指標輪 fine=${f.fine}、粗指標輪 coarse=${c.coarse}` };
      /* 🔴 視窗兩輪相同 —— 否則高度變化可能只是 RWD（這條斷言是本主張的命脈） */
      if (f.vw !== c.vw)
        return { ok: false, detail: `視窗寬度兩輪不同（${f.vw} vs ${c.vw}），無法排除 RWD 的影響` };

      /* ① 按鈕的命中區：真的量到幾何差異，不只是 token 值不同 */
      if (!(parseFloat(c.btnMinH) > parseFloat(f.btnMinH)))
        return { ok: false, detail: `按鈕 min-height 沒變大：細 ${f.btnMinH} / 粗 ${c.btnMinH}` };
      if (!(c.btnH > f.btnH))
        return { ok: false, detail: `按鈕實際高度沒變：細 ${f.btnH}px / 粗 ${c.btnH}px` };

      /* ② 列表項：高度與字級都要變（實測原站 28→36px、13→15px） */
      if (!(c.itemH > f.itemH))
        return { ok: false, detail: `列表項實際高度沒變：細 ${f.itemH}px / 粗 ${c.itemH}px` };
      if (!(parseFloat(c.itemFont) > parseFloat(f.itemFont)))
        return { ok: false, detail: `列表項字級沒變：細 ${f.itemFont} / 粗 ${c.itemFont}` };

      /* ③ 🔴 格線：先確認兩輪都是 grid，否則 `none` 可能只是因為元件不是 grid
            （_pb-src 第一版就是這樣得出假的「重分配」結論）*/
      if (f.itemDisplay !== "grid" || c.itemDisplay !== "grid")
        return { ok: false, detail: `列表項有一輪不是 grid（細 ${f.itemDisplay} / 粗 ${c.itemDisplay}）—— 格線比對不成立` };
      if (f.itemGrid === c.itemGrid)
        return { ok: false, detail: `格線兩輪相同（${f.itemGrid}）—— 那就只是放大，不是版面重分配` };

      /* ④ 🔴 最關鍵的一條：確認它是「重分配」而不是「每一欄都變大」。
            實測原站：10→8（縮）、16→16（不變）、6→8（放大）、28→24（縮）
            ⇒ 必須**至少有一欄變小**，否則就是等比放大，主張不成立。
         ⚠️ 只斷言「格線不同」會讓「每欄都放大 1.3 倍」整組通過，
            而那正是本份要與之區別的做法。*/
      const nums = (s) => s.split(/\s+/).map(parseFloat);
      const fg = nums(f.itemGrid), cg = nums(c.itemGrid);
      if (fg.length !== cg.length)
        return { ok: false, detail: `格線欄數不同（細 ${fg.length} / 粗 ${cg.length}）—— 不是同一個版面結構` };
      const shrunk = fg.filter((v, i) => Number.isFinite(v) && Number.isFinite(cg[i]) && cg[i] < v).length;
      const grew   = fg.filter((v, i) => Number.isFinite(v) && Number.isFinite(cg[i]) && cg[i] > v).length;
      if (shrunk === 0)
        return { ok: false, detail: `粗指標下沒有任何一欄變小（${f.itemGrid} → ${c.itemGrid}）—— 這是等比放大，不是重新分配` };

      return { ok: true, detail:
        `按鈕 min-height ${f.btnMinH}→${c.btnMinH}（實高 ${f.btnH}→${c.btnH}px）；` +
        `列表項 ${f.itemH}→${c.itemH}px、字級 ${f.itemFont}→${c.itemFont}；` +
        `格線 ${f.itemGrid} → ${c.itemGrid}（${shrunk} 欄變小、${grew} 欄變大 ⇒ 重新分配）` +
        `；視窗兩輪皆 ${f.vw}px` };
    },
  },

  {
    id: 3,
    name: "輸入框字級用 any-pointer（不是 pointer），而且觸控側必須 ≥16px",
    why: "pointer 只問主要裝置。筆電接觸控螢幕時 pointer:fine 但 any-pointer:coarse —— 用 pointer 會讓那台機器拿到 14px，使用者用手指點下去時 iOS Safari 就自動縮放整頁",
    async run(cdp) {
      const probe = `(() => {
        const el = document.querySelector('.pb-field');
        if (!el) return { err: 'no .pb-field' };
        const s = getComputedStyle(el);
        return {
          anyCoarse: matchMedia('(any-pointer: coarse)').matches,
          anyFine:   matchMedia('(any-pointer: fine)').matches,
          fontSize: s.fontSize, lineHeight: s.lineHeight,
          vw: innerWidth,
        };
      })()`;
      await asTouch(cdp, false);
      const f = await cdp.evaluate(probe);
      await asTouch(cdp, true);
      const c = await cdp.evaluate(probe);
      if (f.err || c.err) return { ok: false, detail: f.err || c.err };

      if (f.anyFine !== true || c.anyCoarse !== true)
        return { ok: false, detail: `any-pointer 切換沒生效：細輪 anyFine=${f.anyFine}、粗輪 anyCoarse=${c.anyCoarse}` };
      if (f.vw !== c.vw)
        return { ok: false, detail: `視窗寬度兩輪不同（${f.vw} vs ${c.vw}）` };
      if (f.fontSize === c.fontSize)
        return { ok: false, detail: `輸入框字級兩輪相同（${f.fontSize}）—— any-pointer 分支沒生效` };
      /* 🔴 不是「有變就好」，必須變到 ≥16px —— 那是這個分支存在的唯一理由。
            ⚠️ 只驗「有變」會讓 14px → 15px 通過，而 15px 仍然會被 iOS 縮放。*/
      const px = parseFloat(c.fontSize);
      if (!(px >= 16))
        return { ok: false, detail: `粗指標下輸入框只有 ${px}px（<16px，iOS Safari 聚焦時仍會自動縮放整頁）` };

      /* 🔴 反向斷言：這個分支必須真的掛在 any-pointer 上，不是 pointer。
            ⚠️ 兩者在 headless 下會同時切換，所以行為驗證分不出來（G-68）——
               只能從 CSSOM 讀條件文字。這是**規則存在性驗證**，
               輸出必須標明它不是行為驗證。*/
      const rules = await cdp.evaluate(`(() => {
        ${WALK}
        const hit = [];
        const r = _walkAll((rule) => {
          const cond = rule.conditionText || (rule.media && rule.media.mediaText) || '';
          if (!cond) return;
          const sels = [...(rule.cssRules || [])].map(x => x.selectorText).filter(Boolean);
          if (sels.some(s => /\\.pb-field/.test(s))) hit.push({ cond, sels: sels.slice(0, 2) });
        });
        return { hit, sheets: r.sheets, errs: r.errs };
      })()`);
      /* 前置斷言：沒遞迴進 @import 的話計數不可信（G-47 / G-71） */
      if (!rules.sheets || rules.sheets < 5)
        return { ok: false, detail: `只走訪了 ${rules.sheets} 張樣式表（應 ≥5，本 bundle 有 5 條 @import）—— 計數不可信` };
      if (rules.errs.length)
        return { ok: false, detail: `走訪樣式表時有錯誤：${rules.errs.join("; ")}` };
      const onAny  = rules.hit.filter(h => /any-pointer/.test(h.cond));
      const onPtr  = rules.hit.filter(h => /\(\s*pointer\s*:/.test(h.cond) && !/any-pointer/.test(h.cond));
      if (onAny.length < 2)
        return { ok: false, detail: `.pb-field 只在 ${onAny.length} 個 any-pointer 區塊裡（應有 fine 與 coarse 兩個）` };
      if (onPtr.length)
        return { ok: false, detail: `.pb-field 出現在 ${onPtr.length} 個「pointer（非 any-）」區塊裡：${onPtr.map(h => h.cond).join(", ")} —— 混合裝置會拿到錯的字級` };

      return { ok: true, detail:
        `字級 ${f.fontSize}/${f.lineHeight} → ${c.fontSize}/${c.lineHeight}（${px}px ≥ 16px，iOS 不會縮放）；` +
        `⚠️ 規則存在性驗證（非行為驗證，headless 模擬不出混合裝置）：` +
        `.pb-field 落在 ${onAny.length} 個 any-pointer 區塊、0 個純 pointer 區塊；走訪 ${rules.sheets} 張表` };
    },
  },

  {
    id: 4,
    name: "手勢分軸授權，而且 body 不攔手勢",
    why: "JS 的 preventDefault 是全有全無的（攔了整個方向都不能用）；touch-action 可以只授權某一軸，讓使用者在橫向捲動的容器上往下滑仍能捲動整頁",
    async run(cdp) {
      await asTouch(cdp, true);
      const v = await cdp.evaluate(`(() => {
        const sx = document.querySelector('.pb-scroll-x');
        const sy = document.querySelector('.pb-scroll-y');
        if (!sx) return { err: 'no .pb-scroll-x' };
        const a = getComputedStyle(sx);
        return {
          xTouch: a.touchAction, xOverX: a.overscrollBehaviorX,
          yTouch: sy ? getComputedStyle(sy).touchAction : null,
          yOverY: sy ? getComputedStyle(sy).overscrollBehaviorY : null,
          bodyTouch: getComputedStyle(document.body).touchAction,
          htmlTouch: getComputedStyle(document.documentElement).touchAction,
        };
      })()`);
      if (v.err) return { ok: false, detail: v.err };

      /* ① 分軸：pan-x 而不是 none —— none 等於整個容器都不給手勢 */
      if (v.xTouch !== "pan-x")
        return { ok: false, detail: `.pb-scroll-x 的 touch-action=${v.xTouch}（應為 pan-x）—— none 會連縱向捲動一起擋掉` };
      if (v.yTouch !== "pan-y")
        return { ok: false, detail: `.pb-scroll-y 的 touch-action=${v.yTouch}（應為 pan-y）` };
      /* ② overscroll：捲到頭不要把整頁往後拉 */
      if (!/contain/.test(v.xOverX))
        return { ok: false, detail: `.pb-scroll-x 的 overscroll-behavior-x=${v.xOverX}（應為 contain）` };
      if (!/contain/.test(v.yOverY || ""))
        return { ok: false, detail: `.pb-scroll-y 的 overscroll-behavior-y=${v.yOverY}（應為 contain）` };
      /* ③ 🔴 反向斷言：body 與 html 必須是 auto。
            整頁攔手勢正是本份要反對的做法 —— 只驗正面會讓
            「body { touch-action: none }」這種災難通過（整頁不能捲）。*/
      if (v.bodyTouch !== "auto")
        return { ok: false, detail: `body 的 touch-action=${v.bodyTouch}（應為 auto）—— 整頁攔手勢與本主張矛盾` };
      if (v.htmlTouch !== "auto")
        return { ok: false, detail: `html 的 touch-action=${v.htmlTouch}（應為 auto）` };

      return { ok: true, detail:
        `.pb-scroll-x: ${v.xTouch} / overscroll-x ${v.xOverX}；.pb-scroll-y: ${v.yTouch} / overscroll-y ${v.yOverY}；` +
        `反向斷言：body=${v.bodyTouch}、html=${v.htmlTouch}（都沒攔）` };
    },
  },

  {
    id: 5,
    name: "捲軸用標準屬性，bundle 自己 0 處 ::-webkit-scrollbar",
    why: "::-webkit-scrollbar 是非標準的、只有 Blink 支援。原站實測 6 處，本 bundle 改用 scrollbar-width / scrollbar-color",
    async run(cdp) {
      const v = await cdp.evaluate(`(() => {
        ${WALK}
        let webkit = 0; const wkSels = [];
        const r = _walkAll((rule) => {
          const sel = rule.selectorText || '';
          if (/::-webkit-scrollbar/.test(sel)) { webkit++; if (wkSels.length < 4) wkSels.push(sel); }
        });
        const sx = document.querySelector('.pb-scroll-x');
        const sy = document.querySelector('.pb-scroll-y');
        if (!sx || !sy) return { err: 'no .pb-scroll-x / .pb-scroll-y' };
        const a = getComputedStyle(sx), b = getComputedStyle(sy);
        return { webkit, wkSels, sheets: r.sheets, errs: r.errs,
                 xWidth: a.scrollbarWidth, xColor: a.scrollbarColor,
                 yWidth: b.scrollbarWidth, yColor: b.scrollbarColor,
                 xGutter: a.scrollbarGutter };
      })()`);
      if (v.err) return { ok: false, detail: v.err };
      /* 🔴 前置斷言：沒遞迴進 @import 的話 webkit=0 是「沒數到」不是「沒有」（G-71）。
            ⚠️ 這條守衛在 radix-input 是事後補的 —— 當時 webkit 永遠回 0，
               負向控制的植入全綠通過，那個反向斷言等於不存在。*/
      if (!v.sheets || v.sheets < 5)
        return { ok: false, detail: `只走訪了 ${v.sheets} 張樣式表（應 ≥5）—— 沒有遞迴進 @import，webkit 計數不可信` };
      if (v.errs.length)
        return { ok: false, detail: `走訪樣式表時有錯誤：${v.errs.join("; ")}` };
      /* ① 標準屬性真的生效（量 computed，不是看規則在不在） */
      if (v.xWidth !== "thin" || v.yWidth !== "thin")
        return { ok: false, detail: `scrollbar-width 不是 thin（x=${v.xWidth} / y=${v.yWidth}）` };
      if (!v.xColor || v.xColor === "auto")
        return { ok: false, detail: `.pb-scroll-x 的 scrollbar-color=${v.xColor}（沒設）` };
      /* ② 🔴 反向斷言：主張是「用標準屬性取代 webkit 偽元素」，
            所以 bundle 自己不該有任何一處 */
      if (v.webkit > 0)
        return { ok: false, detail: `bundle 自己用了 ${v.webkit} 處 ::-webkit-scrollbar（${v.wkSels.join(", ")}）—— 與本主張矛盾` };

      return { ok: true, detail:
        `scrollbar-width x/y = ${v.xWidth}/${v.yWidth}、color = ${v.xColor}；` +
        `::-webkit-scrollbar ${v.webkit} 處（原站 6 處），走訪 ${v.sheets} 張表；` +
        `⚠️ 誠實記錄：scrollbar-gutter=${v.xGutter} —— 原站 0 處，本份不補（第 1 份 radix-input 有 2 處）` };
    },
  },

  {
    id: 6,
    name: "能力層與偏好層互不取代也互不干擾",
    why: "prefers-* 是使用者選的（偏好），hover/pointer 是硬體決定的（能力）。關掉動態不該讓命中區縮小 —— 那是兩件無關的事",
    async run(cdp) {
      await asTouch(cdp, true);
      await prefs(cdp, { "prefers-reduced-motion": "reduce" });
      const v = await cdp.evaluate(`(() => {
        const btn  = document.querySelector('.pb-btn:not(.pb-btn--solid):not([disabled])');
        const item = document.querySelector('.pb-item');
        if (!btn || !item) return { err: 'no .pb-btn / .pb-item' };
        const bs = getComputedStyle(btn), is = getComputedStyle(item);
        return {
          cap:  matchMedia('not (hover: hover)').matches,
          pref: matchMedia('(prefers-reduced-motion: reduce)').matches,
          dur: bs.transitionDuration,
          btnMinH: bs.minHeight,
          itemFont: is.fontSize,
          itemGrid: is.gridTemplateColumns,
        };
      })()`);
      await prefs(cdp, {}).catch(() => {});
      if (v.err) return { ok: false, detail: v.err };

      if (!(v.cap && v.pref))
        return { ok: false, detail: `兩套查詢沒同時生效：not (hover:hover)=${v.cap}、prefers-reduced-motion=${v.pref}` };
      if (!/^0s/.test(v.dur))
        return { ok: false, detail: `prefers-reduced-motion:reduce 下 transition-duration 仍是 ${v.dur}` };
      /* 🔴 關鍵：偏好層關掉動態，但不可把能力層一起關掉。
            ⚠️ 三個都要查 —— 只查命中區會漏掉「字級或格線被偏好層蓋掉」。*/
      if (parseFloat(v.btnMinH) < 36)
        return { ok: false, detail: `偏好層生效後按鈕 min-height 掉到 ${v.btnMinH}（應維持 36px）—— 能力層被偏好層蓋掉` };
      if (parseFloat(v.itemFont) < 15)
        return { ok: false, detail: `偏好層生效後列表項字級掉到 ${v.itemFont}（應維持 15px）` };
      if (!/8px/.test(v.itemGrid))
        return { ok: false, detail: `偏好層生效後格線變成 ${v.itemGrid}（應仍是粗指標那套，含 8px 欄）` };

      return { ok: true, detail:
        `偏好層關掉 transition（${v.dur}）；能力層仍維持 min-height=${v.btnMinH}、` +
        `字級=${v.itemFont}、格線=${v.itemGrid} —— 兩層各自生效、互不干擾` };
    },
  },
];

const page = ["examples/home.html", "examples/index.html"].find((p) => existsSync(join(BUNDLE, p)));
if (!page) { console.error(`✗ 找不到 bundles/${SLUG}/examples/home.html`); process.exit(1); }

const srv = await serve(BUNDLE);
const cdp = new CDP();
let pass = 0;
try {
  await cdp.launch();
  await cdp.newPage();   /* 🔴 建 target 並 attach，之後一律走 cdp.s(...) */
  await cdp.s("Emulation.setDeviceMetricsOverride",
    { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: `http://127.0.0.1:${srv.port}/${page}` });
  await sleep(1800);

  console.log(`主張驗證 — ${SLUG}（量的是 bundle 的 ${page}，不是原站）\n`);
  for (const c of CLAIMS) {
    let r;
    try { r = await c.run(cdp); } catch (e) { r = { ok: false, detail: `擲出：${e.message}` }; }
    console.log(`${r.ok ? "✅" : "❌"} 主張${c.id}：${c.name}`);
    console.log(`     理由：${c.why}`);
    console.log(`     實測：${r.detail}\n`);
    if (r.ok) pass++;
  }
  console.log(`${"=".repeat(70)}\n結果：${pass}/${CLAIMS.length} 條主張成立`);
} finally {
  cdp.close();
  srv.close();
}
process.exit(pass === CLAIMS.length ? 0 : 1);
