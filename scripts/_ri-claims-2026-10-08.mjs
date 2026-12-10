#!/usr/bin/env node
/* 2026-10-08 主張驗證：radix-input 的「輸入裝置能力」六條主張，用真瀏覽器量 computed
 *
 * 🔴 為什麼要這支（G-23：沒有現成工具驗這個維度的核心主張）：
 *    verify.mjs / audit-render.mjs 驗的是「內部一致」（G-7），
 *    沒有任何一關問「(hover: hover) 下與 (hover: none) 下真的不一樣嗎」。
 *    而本 bundle 的識別度**在一般瀏覽下完全看不見** ——
 *    桌機看到的是一套樣式、觸控裝置看到的是另一套，截圖比對與目視都抓不到差異。
 *
 * 🔴 量法：CDP 的 Emulation.setEmulatedMedia 可以強制 hover/pointer/any-pointer，
 *    所以能在同一個無頭瀏覽器裡跑兩輪（能 hover vs 不能 hover）量同一個元素，
 *    **真的有差**才算主張成立。
 *    ⚠️ 每一條都先斷言「模擬本身生效了」（matchMedia 的答案對不對），
 *       否則兩輪量到同一件事，主張會「假成立」（G-71 同形：
 *       量測沒跑會偽裝成判準成立/不成立）。
 *
 * ⚠️ 量的是 bundle 自己的 examples 頁，不是原站 —— 原站的值只當設計依據，
 *    bundle 能不能用必須量 bundle。
 *
 * 🔴 CDP 清理照 capture.mjs 的模式（CLAUDE.md 紅線：55 支 spawn Chrome 的腳本
 *    曾經全部沒有 exit handler，留下永生瀏覽器且完全靜默）：
 *    #hook() 掛在 spawn 的下一行、close() 冪等、SIGINT 自己 process.exit、
 *    拋棄式 profile 真的刪。
 *
 * 用法：node scripts/_ri-claims-2026-10-08.mjs [--bundle <slug>]
 * 退出碼：0 = 全部主張成立；1 = 有主張不成立（印出哪一條）
 */
import { spawn } from "node:child_process";
import { readFileSync, existsSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const argv = process.argv.slice(2);
const bi = argv.indexOf("--bundle");
const SLUG = bi >= 0 && argv[bi + 1] && !argv[bi + 1].startsWith("--") ? argv[bi + 1] : "radix-input";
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
    this.profile = `/tmp/dl-riclaims-${Date.now()}`;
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
const CLAIMS = [
  {
    id: 1,
    name: "hover 樣式只存在於「真的能 hover」的裝置",
    why: "觸控裝置上 :hover 會黏住（點一下樣式留著不走），所以 hover 樣式必須包在 (hover: hover) 裡",
    async run(cdp) {
      const probe = `(() => {
        const el = document.querySelector('[data-ri-claim="hover-target"]');
        if (!el) return { err: 'no [data-ri-claim=hover-target]' };
        const s = getComputedStyle(el);
        return { matches: matchMedia('(hover: hover)').matches,
                 lift: s.getPropertyValue('--ri-hover-lift').trim(),
                 tint: s.getPropertyValue('--ri-hover-tint').trim(),
                 vw: innerWidth };
      })()`;
      await asTouch(cdp, false);
      const desk = await cdp.evaluate(probe);
      await asTouch(cdp, true);
      const touch = await cdp.evaluate(probe);
      if (desk.err || touch.err) return { ok: false, detail: desk.err || touch.err };
      /* ① 先確認能力切換真的生效，否則下面的比較沒有意義（G-71） */
      if (desk.matches !== true || touch.matches !== false)
        return { ok: false, detail: `能力切換沒生效：桌機輪 (hover:hover)=${desk.matches}、觸控輪=${touch.matches}` };
      /* ② 視窗寬度兩輪必須相同 —— 排除 RWD 的影響 */
      if (desk.vw !== touch.vw)
        return { ok: false, detail: `視窗寬度兩輪不同（${desk.vw} vs ${touch.vw}）` };
      /* ③ 能 hover 時 lift 有值；不能 hover 時必須是 0（效果整組不存在） */
      if (!(parseFloat(desk.lift) > 0))
        return { ok: false, detail: `能 hover 時 --ri-hover-lift=${desk.lift || "(空)"}，應為正值` };
      if (parseFloat(touch.lift || "0") !== 0)
        return { ok: false, detail: `不能 hover 時 --ri-hover-lift=${touch.lift}，應為 0` };
      if (touch.tint !== "transparent")
        return { ok: false, detail: `不能 hover 時 --ri-hover-tint=${touch.tint}，應為 transparent` };
      return { ok: true, detail: `(hover:hover) → lift ${desk.lift} / tint ${desk.tint}；(hover:none) → lift ${touch.lift} / tint ${touch.tint}（視窗兩輪皆 ${desk.vw}px）` };
    },
  },
  {
    id: 2,
    name: "命中區尺寸由指標精度決定，不是由視窗寬度決定",
    why: "粗指標（手指）要 44px 命中區、細指標（滑鼠）不必 —— 這是能力問題，不是尺寸問題",
    async run(cdp) {
      const probe = `(() => {
        const el = document.querySelector('[data-ri-claim="touch-target"]');
        const btn = document.querySelector('[data-ri-claim="hover-target"]');
        if (!el || !btn) return { err: 'no touch-target / hover-target' };
        const cs = getComputedStyle(el);
        return { coarse: matchMedia('(pointer: coarse)').matches,
                 hitMin: cs.getPropertyValue('--ri-hit-min').trim(),
                 btnH: Math.round(btn.getBoundingClientRect().height * 100) / 100,
                 vw: innerWidth };
      })()`;
      await asTouch(cdp, false);
      const fine = await cdp.evaluate(probe);
      await asTouch(cdp, true);
      const coarse = await cdp.evaluate(probe);
      if (fine.err || coarse.err) return { ok: false, detail: fine.err || coarse.err };
      if (fine.coarse !== false || coarse.coarse !== true)
        return { ok: false, detail: `pointer 切換沒生效：細指標輪 coarse=${fine.coarse}、粗指標輪 coarse=${coarse.coarse}` };
      /* 🔴 視窗寬度兩輪相同 ⇒ 高度變化只能是 pointer 造成的，不是 RWD */
      if (fine.vw !== coarse.vw)
        return { ok: false, detail: `視窗寬度兩輪不同（${fine.vw} vs ${coarse.vw}），無法排除 RWD 的影響` };
      if (parseFloat(coarse.hitMin) < 44)
        return { ok: false, detail: `粗指標下 --ri-hit-min=${coarse.hitMin}，應 ≥44px（WCAG 2.5.5 AAA）` };
      if (!(parseFloat(fine.hitMin) < parseFloat(coarse.hitMin)))
        return { ok: false, detail: `細指標 ${fine.hitMin} 沒有小於粗指標 ${coarse.hitMin}` };
      /* 真的量到幾何差異，不只是 token 值不同 */
      if (!(coarse.btnH > fine.btnH))
        return { ok: false, detail: `按鈕實際高度沒變：細指標 ${fine.btnH}px、粗指標 ${coarse.btnH}px` };
      return { ok: true, detail: `--ri-hit-min ${fine.hitMin} → ${coarse.hitMin}；按鈕實高 ${fine.btnH}px → ${coarse.btnH}px（視窗兩輪皆 ${fine.vw}px）` };
    },
  },
  {
    id: 3,
    name: "any-pointer 與 pointer 問的是兩件不同的事（規則存在性驗證）",
    why: "pointer 只問主要裝置；any-pointer 問「有沒有任何一個」—— 筆電接觸控螢幕時兩者答案不同，這個情境只有 any-* 查得到",
    /* 🔴 這一條與其他五條不同：它是**規則存在性驗證**，不是行為驗證。
       理由（工具限制，G-68）：headless 的觸控模擬是整組切換的 ——
       開觸控就 pointer:coarse ＋ any-pointer:coarse，
       做不出 pointer:fine ＋ any-pointer:coarse 這個「混合裝置」組合。
       ⚠️ 所以不可以寫成「實測混合裝置下 XXX」—— 那會是假的實測。
       能驗的是：① 規則真的在 CSSOM 裡（不是寫在註解或打錯字）
                 ② 瀏覽器解析得了這個條件（conditionText 讀得出來）
                 ③ 規則裡真的有改東西（不是空殼） */
    async run(cdp) {
      const v = await cdp.evaluate(`(() => {
        const out = { rules: [], errs: [], sheets: 0 };
        /* 🔴 G-47：必須遞迴進 @import 的子表。本 bundle 的 styles.css 只有五條
              @import，真正的規則全在子表裡 —— 不遞迴的話命中數是 0，
              而那會被誤讀成「規則不存在」。 */
        const walkSheet = (sheet, depth) => {
          if (depth > 6) return;
          out.sheets++;
          let rules;
          /* cssRules 在跨來源時會擲 SecurityError，被吞掉就變成「這張表沒有規則」（G-98） */
          try { rules = sheet.cssRules; } catch (e) { out.errs.push((sheet.href || '(inline)') + ': ' + e.name); return; }
          walkRules(rules, depth);
        };
        const walkRules = (list, depth) => {
          for (const r of list) {
            /* CSSImportRule：往下進它的 styleSheet */
            if (r.styleSheet) { walkSheet(r.styleSheet, depth + 1); continue; }
            const cond = r.conditionText || (r.media && r.media.mediaText) || '';
            if (cond && /any-pointer/.test(cond)) {
              const decls = [];
              for (const inner of r.cssRules || []) {
                if (!inner.style) continue;
                for (let i = 0; i < inner.style.length; i++) {
                  const p = inner.style[i];
                  decls.push(p + ': ' + inner.style.getPropertyValue(p).trim());
                }
              }
              out.rules.push({ cond, decls, sel: [...(r.cssRules || [])].map(x => x.selectorText).filter(Boolean).slice(0, 3) });
            }
            if (r.cssRules) walkRules(r.cssRules, depth);
          }
        };
        for (const s of document.styleSheets) walkSheet(s, 0);
        out.el = !!document.querySelector('[data-ri-claim="anypointer-target"]');
        return out;
      })()`);
      if (!v.el) return { ok: false, detail: "缺少 [data-ri-claim=anypointer-target]" };
      const real = v.rules || [];
      if (!real.length)
        return { ok: false, detail: `走訪 ${v.sheets} 張樣式表後找不到任何含 any-pointer 的規則（讀取錯誤：${(v.errs || []).join("; ") || "無"}）` };
      /* ② 條件必須是「複合」的 —— 單獨 any-pointer 無法區分混合裝置 */
      const isCompound = (c) => /\bpointer\s*:/.test(c.replace(/any-pointer/g, ""));
      const compound = real.filter((r) => isCompound(r.cond));
      if (!compound.length)
        return { ok: false, detail: `有 any-pointer 規則但沒有與 pointer 複合的條件：${real.map((r) => r.cond).join(" / ")}` };
      /* 🔴 ②-b **全部**都要是複合的，不是「至少有一條」。
            理由（負向控制植入③當場教的）：複合條件在 input.css / layout.css /
            components.css 各有一份，若只驗「至少存在一條」，
            把其中一處退化成單獨 `any-pointer` **不會被抓到** ——
            而那個退化會讓該檔案的規則在「純觸控裝置」上也誤命中
            （純觸控的 any-pointer 也是 coarse），正是本主張要防的混淆。 */
      const degraded = real.filter((r) => !isCompound(r.cond));
      if (degraded.length)
        return { ok: false, detail: `有 ${degraded.length} 條 any-pointer 規則不是複合條件（會在純觸控裝置上誤命中）：${degraded.map((r) => "@media " + r.cond).join(" / ")}` };
      /* ③ 規則不是空殼 */
      const withDecls = compound.filter((r) => (r.decls || []).length > 0);
      if (!withDecls.length)
        return { ok: false, detail: `複合條件存在但規則是空的：${compound.map((r) => r.cond).join(" / ")}` };
      const sample = withDecls[0];
      return {
        ok: true,
        detail: `⚠️ 規則存在性驗證（非行為驗證，理由見檔頭「結論二」）：` +
          `走訪 ${v.sheets} 張表，解析出 ${withDecls.length} 條 any-pointer×pointer 複合條件，` +
          `例「@media ${sample.cond}」在 ${sample.sel.join(", ")} 上改了 ` +
          `${sample.decls.length} 個宣告（${sample.decls.slice(0, 3).join("; ")}）`,
      };
    },
  },
  {
    id: 4,
    name: "手勢的攔截交給 CSS，不是 JS preventDefault",
    why: "touch-action / overscroll-behavior 讓瀏覽器自己處理；JS 攔手勢會連帶卡住整頁捲動",
    async run(cdp) {
      await asTouch(cdp, true);
      const v = await cdp.evaluate(`(() => {
        const out = {};
        for (const [k, sel] of Object.entries({
          pan: '[data-ri-claim="pan-area"]',
          chain: '[data-ri-claim="overscroll-area"]',
        })) {
          const el = document.querySelector(sel);
          if (!el) { out[k] = null; continue; }
          const s = getComputedStyle(el);
          out[k] = { touchAction: s.touchAction,
                     overscroll: s.overscrollBehaviorY || s.overscrollBehavior };
        }
        /* 🔴 同時確認 body 沒有被整頁攔掉 —— 那是本份要反對的做法 */
        out.body = getComputedStyle(document.body).touchAction;
        return out;
      })()`);
      if (!v.pan || !v.chain)
        return { ok: false, detail: `缺測試元素：pan=${!!v.pan} chain=${!!v.chain}` };
      if (v.pan.touchAction === "auto")
        return { ok: false, detail: `pan-area 的 touch-action 是 auto（等於沒設）` };
      if (!/^pan-y/.test(v.pan.touchAction))
        return { ok: false, detail: `pan-area 的 touch-action 是 ${v.pan.touchAction}，應為 pan-y（只攔橫向、縱向留給瀏覽器）` };
      if (!/contain|none/.test(v.chain.overscroll))
        return { ok: false, detail: `overscroll-area 的 overscroll-behavior-y 是 ${v.chain.overscroll}，應為 contain 或 none` };
      /* 🔴 關鍵的反向斷言：body 不可被攔 */
      if (v.body !== "auto")
        return { ok: false, detail: `body 的 touch-action 是 ${v.body} —— 整頁捲動被攔掉了，正是本份要反對的做法` };
      return { ok: true, detail: `pan-area touch-action=${v.pan.touchAction}（縱向留給瀏覽器）、overscroll-behavior-y=${v.chain.overscroll}、body 仍是 auto` };
    },
  },
  {
    id: 5,
    name: "捲軸用標準屬性算進版面，不靠 ::-webkit-scrollbar",
    why: "scrollbar-gutter 讓空間先留好（避免捲軸出現時版面左右跳動），而 ::-webkit-scrollbar 是非標準、只有 Blink 認",
    async run(cdp) {
      const v = await cdp.evaluate(`(() => {
        const el = document.querySelector('[data-ri-claim="scroll-area"], [data-ri-claim-2="scroll-area"]');
        if (!el) return { err: 'no [data-ri-claim=scroll-area]' };
        const s = getComputedStyle(el);
        const h = getComputedStyle(document.documentElement);
        /* 數一下 bundle 自己有沒有用非標準的 ::-webkit-scrollbar
           🔴 G-47／G-12：必須遞迴進 @import 的子表。
              第一版沒遞迴 ⇒ 永遠數到 0 ⇒ 負向控制的植入⑥（加一處
              ::-webkit-scrollbar）**全綠通過**，而那個反向斷言等於不存在。
              ⚠️ 同一支腳本的主張 3 已經為 @import 寫了遞迴，這裡卻漏了 ——
                 「修好一個函式不等於修好這個問題」。 */
        let webkit = 0, sheets = 0;
        const wkSels = [];
        const walkSheet = (sheet, depth) => {
          if (depth > 6) return;
          sheets++;
          let rules; try { rules = sheet.cssRules; } catch { return; }
          walkRules(rules, depth);
        };
        const walkRules = (list, depth) => {
          for (const r of list) {
            if (r.styleSheet) { walkSheet(r.styleSheet, depth + 1); continue; }
            if (r.selectorText && /::-webkit-scrollbar/.test(r.selectorText)) {
              webkit++; wkSels.push(r.selectorText);
            }
            if (r.cssRules) walkRules(r.cssRules, depth);
          }
        };
        for (const s of document.styleSheets) walkSheet(s, 0);
        return { gutter: s.scrollbarGutter, width: s.scrollbarWidth, color: s.scrollbarColor,
                 htmlGutter: h.scrollbarGutter, webkit, wkSels, sheets };
      })()`);
      if (v.err) return { ok: false, detail: v.err };
      /* 🔴 先確認走訪真的有進行 —— 若 sheets 太少代表沒遞迴進 @import，
            那時 webkit=0 是「沒數到」不是「沒有」（G-71） */
      if (!v.sheets || v.sheets < 5)
        return { ok: false, detail: `只走訪了 ${v.sheets} 張樣式表 —— 沒有遞迴進 @import，webkit 計數不可信` };
      if (!v.gutter || v.gutter === "auto")
        return { ok: false, detail: `捲動容器的 scrollbar-gutter=${v.gutter}（沒設或 auto ＝ 沒把捲軸算進版面）` };
      if (!v.htmlGutter || v.htmlGutter === "auto")
        return { ok: false, detail: `html 的 scrollbar-gutter=${v.htmlGutter} —— 整頁的捲軸沒有先留位，內容變長時版面會左右跳` };
      /* 🔴 反向斷言：既然主張是「用標準屬性取代 ::-webkit-scrollbar」，
            那 bundle 自己就不該有 ::-webkit-scrollbar（原站有 10 處） */
      if (v.webkit > 0)
        return { ok: false, detail: `bundle 自己用了 ${v.webkit} 處 ::-webkit-scrollbar（${v.wkSels.join(", ")}）—— 與本主張矛盾` };
      return { ok: true, detail: `容器 scrollbar-gutter=${v.gutter}、html=${v.htmlGutter}、width=${v.width}、color=${v.color}；走訪 ${v.sheets} 張表，::-webkit-scrollbar ${v.webkit} 處（原站 10 處）` };
    },
  },
  {
    id: 6,
    name: "能力查詢與偏好查詢是兩套，互不取代也互不干擾",
    why: "preference-adaptive（contrast-yield／nhs-forced）處理的是 prefers-*（使用者選的）；本維度是裝置能力（硬體事實）。兩者必須能同時生效",
    async run(cdp) {
      /* 能力層：觸控；偏好層：要求減少動態 —— 兩個不同的 API，正好證明它們正交 */
      await asTouch(cdp, true);
      await prefs(cdp, { "prefers-reduced-motion": "reduce" });
      const v = await cdp.evaluate(`(() => {
        const el = document.querySelector('[data-ri-claim="hover-target"]');
        const t = document.querySelector('[data-ri-claim="touch-target"]');
        if (!el || !t) return { err: 'no hover-target / touch-target' };
        const cs = getComputedStyle(t);
        return { cap: matchMedia('(hover: none)').matches,
                 pref: matchMedia('(prefers-reduced-motion: reduce)').matches,
                 dur: getComputedStyle(el).transitionDuration,
                 hitMin: cs.getPropertyValue('--ri-hit-min').trim() };
      })()`);
      /* 收尾：把偏好清掉，避免影響後續（本條是最後一條，但仍照做） */
      await prefs(cdp, {}).catch(() => {});
      if (v.err) return { ok: false, detail: v.err };
      if (!(v.cap && v.pref))
        return { ok: false, detail: `兩套查詢沒同時生效：(hover:none)=${v.cap}、(prefers-reduced-motion:reduce)=${v.pref}` };
      if (!/^0s/.test(v.dur))
        return { ok: false, detail: `prefers-reduced-motion:reduce 下 transition-duration 仍是 ${v.dur}` };
      /* 🔴 關鍵：偏好層關掉動態，但不可把能力層的命中區一起關掉 */
      if (parseFloat(v.hitMin) < 44)
        return { ok: false, detail: `偏好層生效後 --ri-hit-min 掉到 ${v.hitMin} —— 能力層被偏好層蓋掉了` };
      return { ok: true, detail: `偏好層關掉 transition（${v.dur}），能力層仍維持 --ri-hit-min=${v.hitMin} —— 兩層各自生效、互不干擾` };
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
