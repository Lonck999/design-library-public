#!/usr/bin/env node
/* _vf-state-verify.mjs — 驗 verdant-form 的核心主張（G-23）
 *
 * 🔴 存在理由：五支通用驗證器（verify / check-bundles / verify-fonts /
 *    audit-render / design.md lint）沒有任何一支回答得了這句話：
 *
 *      「狀態來自瀏覽器的驗證態，不是 JS 加的 class」
 *
 *    如果 :user-invalid 其實沒生效（選擇器打錯、被別的規則蓋掉、
 *    瀏覽器不支援），整份 bundle 的賣點就是假的 ——
 *    而那五支工具會全部通過，因為 bundle 內部完全自洽（G-7）。
 *
 * 做法：開真瀏覽器載入 examples/signup.html，用 CDP 模擬真實互動
 *      （聚焦 → 輸入 → 離開），在每一步讀 computed style。
 *
 * 🔴 每一項都有「該變的變了」與「不該變的沒變」兩個方向
 *    —— 只測一個方向等於沒測。
 *
 * 用法：node scripts/_vf-state-verify.mjs [--keep]
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PAGE = path.join(ROOT, "bundles/verdant-form/examples/signup.html");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let fails = 0;
const ok = (c, msg) => { console.log(`${c ? "✓" : "✗"} ${msg}`); if (!c) fails++; };

class CDP {
  constructor() { this.id = 0; this.pending = new Map(); }
  async launch() {
    this.profile = `/tmp/dl-vfstate-${Date.now()}`;
    this.proc = spawn(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox",
      `--remote-debugging-port=${PORT}`, `--user-data-dir=${this.profile}`,
      "--no-first-run", "--disable-extensions", "--disable-sync",
      "--hide-scrollbars", "--allow-file-access-from-files",
      "--window-size=1280,900", "about:blank",
    ], { stdio: "ignore", detached: true });
    const t0 = Date.now(); let ver;
    while (Date.now() - t0 < 25000) {
      try {
        const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
        if (r.ok) { ver = await r.json(); break; }
      } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error("Chrome 啟動逾時");
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = () => rej(new Error("WS 連線失敗"));
    });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      }
    };
  }
  send(method, params = {}, sessionId = this.sid) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      const msg = { id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); rej(new Error(method + " 逾時")); }
      }, 45000);
    });
  }
  /* 🔴 瀏覽器層的 WebSocket 不認得 Runtime.enable —— 必須先開一個 target
     並 attach 取得 sessionId，之後所有呼叫都帶著它（verify.mjs 同做法）。 */
  async newPage() {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" }, null);
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true }, null);
    this.sid = sessionId;
    await this.send("Page.enable");
    await this.send("Runtime.enable");
    await this.send("Log.enable");
    return sessionId;
  }
  async evaluate(expr) {
    const r = await this.send("Runtime.evaluate", {
      expression: expr, returnByValue: true, awaitPromise: true,
    });
    if (r.exceptionDetails)
      throw new Error(r.exceptionDetails.exception?.description || "eval 失敗");
    return r.result.value;
  }
  async close() {
    try { this.ws?.close(); } catch {}
    try { process.kill(-this.proc.pid, "SIGKILL"); } catch {}
  }
}

if (!existsSync(PAGE)) { console.error(`找不到 ${PAGE}`); process.exit(1); }

const cdp = new CDP();
/* 🔴 收尾一律包 try/catch，否則這裡丟例外會掩蓋掉所有斷言結果 */
try {
  await cdp.launch();
  await cdp.newPage();
  await cdp.send("Page.navigate", { url: `file://${PAGE}` });
  await sleep(1800);

  /* ── ① 載入當下：必填但空的欄位「不可以」是紅的 ──────────
     這是 :user-invalid 與 :invalid 的分界，也是選這個機制的理由。 */
  const pristine = await cdp.evaluate(`
    (() => {
      const el = document.querySelector('input[name="email"]');
      const cs = getComputedStyle(el);
      return {
        matchesInvalid:     el.matches(':invalid'),
        matchesUserInvalid: el.matches(':user-invalid'),
        border: cs.borderTopColor,
      };
    })()
  `);
  ok(pristine.matchesInvalid === true,
    `① 空的必填欄位確實符合 :invalid（${pristine.matchesInvalid}）—— 對照組`);
  ok(pristine.matchesUserInvalid === false,
    `① 但**不**符合 :user-invalid —— 使用者還沒碰過，不該報錯`);
  const NEUTRAL = pristine.border;
  console.log(`   （中性邊框色 = ${NEUTRAL}）`);

  /* ── ② 輸入無效值並離開 → 必須變成 danger ───────────────
     🔴 用真的鍵盤事件而不是 el.value = "..."：
        直接設 value 不會觸發「使用者已互動」這個內部旗標，
        :user-invalid 就不會生效 —— 那會讓這個測試假性失敗，
        然後我就會去「修」一個根本沒壞的 bundle。 */
  await cdp.evaluate(`document.querySelector('input[name="email"]').focus()`);
  for (const ch of "abc") {
    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", text: ch });
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp" });
  }
  await cdp.evaluate(`document.querySelector('input[name="email"]').blur()`);
  await sleep(400);

  const invalid = await cdp.evaluate(`
    (() => {
      const el = document.querySelector('input[name="email"]');
      const cs = getComputedStyle(el);
      return {
        value: el.value,
        matchesUserInvalid: el.matches(':user-invalid'),
        border: cs.borderTopColor,
        classes: el.className,
        danger: getComputedStyle(document.documentElement)
                  .getPropertyValue('--vf-danger').trim(),
      };
    })()
  `);
  ok(invalid.value === "abc", `② 鍵盤事件確實輸入了值（"${invalid.value}"）`);
  ok(invalid.matchesUserInvalid === true, "② 互動後符合 :user-invalid");
  ok(invalid.border !== NEUTRAL,
    `② 邊框確實變了：${NEUTRAL} → ${invalid.border}`);

  /* 🔴 「變了」還不夠 —— 要變成**那個角色的顏色**。
        只斷言「有變化」的話，變成隨便一個顏色也會通過。 */
  const toRgb = (hex) => {
    const s = hex.replace("#", "");
    const n = s.length === 3 ? s.split("").map((c) => c + c).join("") : s;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
    return `rgb(${r}, ${g}, ${b})`;
  };
  ok(invalid.border === toRgb(invalid.danger),
    `② 而且變成的正是 --vf-danger（${invalid.danger} = ${toRgb(invalid.danger)}）`);

  /* 🔴 負向控制：整個過程不可以有任何 class 被加上去。
        這一項才是「狀態不是 JS 加的 class」這句話的直接證據。 */
  ok(invalid.classes === "vf-input",
    `② class 從頭到尾沒變（"${invalid.classes}"）—— 狀態不在 class 上`);

  /* ── ③ 改成有效值 → 必須變成 success ──────────────────── */
  await cdp.evaluate(`
    (() => { const el = document.querySelector('input[name="email"]');
             el.focus(); el.select(); })()
  `);
  for (const ch of "user@example.com") {
    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", text: ch });
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp" });
  }
  await cdp.evaluate(`document.querySelector('input[name="email"]').blur()`);
  await sleep(400);

  const valid = await cdp.evaluate(`
    (() => {
      const el = document.querySelector('input[name="email"]');
      return {
        value: el.value,
        userValid: el.matches(':user-valid'),
        border: getComputedStyle(el).borderTopColor,
        success: getComputedStyle(document.documentElement)
                   .getPropertyValue('--vf-success').trim(),
      };
    })()
  `);
  ok(valid.userValid === true, `③ 改成有效值後符合 :user-valid（"${valid.value}"）`);
  ok(valid.border === toRgb(valid.success),
    `③ 邊框變成 --vf-success（${valid.success}）—— 成功態不是「紅色消失」而是有自己的訊號`);

  /* ── ④ :has() 真的把狀態往上傳給 label ────────────────── */
  const hasTest = await cdp.evaluate(`
    (() => {
      const el = document.querySelector('input[name="site"]');   /* 選填 */
      const req = document.querySelector('input[name="email"]'); /* 必填 */
      const lbl = (i) => i.closest('label');
      const star = (i) => getComputedStyle(lbl(i), '::before').content;
      const dis  = document.querySelector('input[disabled]');
      return {
        requiredStar: star(req),
        optionalStar: star(el),
        disabledLabelColor: getComputedStyle(lbl(dis)).color,
        normalLabelColor:   getComputedStyle(lbl(req)).color,
        muted: getComputedStyle(document.documentElement)
                 .getPropertyValue('--vf-muted').trim(),
      };
    })()
  `);
  ok(/\*/.test(hasTest.requiredStar),
    `④ required 欄位的 label 長出星號（content=${hasTest.requiredStar}）`);
  /* 反向：選填欄位不可以有星號 —— 少了這條，「所有 label 都有星號」也會全綠 */
  ok(!/\*/.test(hasTest.optionalStar),
    `④ 選填欄位的 label **沒有**星號（content=${hasTest.optionalStar}）`);
  ok(hasTest.disabledLabelColor === toRgb(hasTest.muted),
    `④ 停用欄位的整個 label 變成 --vf-muted（${hasTest.disabledLabelColor}）`);
  ok(hasTest.disabledLabelColor !== hasTest.normalLabelColor,
    `④ 而正常 label 沒變（${hasTest.normalLabelColor}）`);

  /* ── ⑤ meter 的三階由瀏覽器判定 ───────────────────────
     🔴 這一項只能量「三條 meter 的 CSS 規則完全相同」＋
        「瀏覽器內部的 optimum 分級不同」。
        ::-webkit-meter-*-value 的 computed style 拿不到
        （偽元素在 UA shadow DOM 裡），所以改驗
        **它們的 CSS 沒有任何差異**，那正是主張的內容。 */
  const meters = await cdp.evaluate(`
    (() => {
      const ms = [...document.querySelectorAll('meter')].slice(0, 3);
      return ms.map(m => ({
        value: m.value, low: m.low, high: m.high, optimum: m.optimum,
        cls: m.className,
        /* 三者的自身 computed style 應完全相同 */
        sig: ['background-color','border-radius','height','appearance']
               .map(p => getComputedStyle(m)[p]).join('|'),
      }));
    })()
  `);
  ok(meters.length === 3, `⑤ 找到 3 條 meter`);
  ok(new Set(meters.map((m) => m.sig)).size === 1,
    "⑤ 三條 meter 的 computed style 完全相同 —— 沒有針對某一條寫特例");
  ok(new Set(meters.map((m) => m.cls)).size === 1,
    `⑤ 三條共用同一個 class（"${meters[0].cls}"）`);
  const buckets = meters.map((m) =>
    m.value <= m.low ? "optimum" : m.value <= m.high ? "sub" : "sub-sub");
  ok(new Set(buckets).size === 3,
    `⑤ 但三者落在三個不同的語意分級：${buckets.join(" / ")} —— 顏色是瀏覽器判的`);

  /* ── ⑥ 頁面上沒有任何 JS 在改 class（本主張的最後一道） ──
     🔴 判準不是「JS 少」而是「JS 有沒有碰 classList / className / style」。
        signup.html 唯一的 JS 是設 indeterminate（DOM 屬性，不是樣式）。 */
  const js = await cdp.evaluate(`
    (() => {
      const src = [...document.querySelectorAll('script')]
        .map(s => s.textContent).join('\\n');
      return {
        len: src.replace(/\\s+/g,'').length,
        touchesClass: /classList|className|setAttribute\\(\\s*['"]class/.test(src),
        touchesStyle: /\\.style\\./.test(src),
        external: [...document.querySelectorAll('script[src]')].length,
      };
    })()
  `);
  ok(js.external === 0, "⑥ 沒有外部 JS");
  ok(js.touchesClass === false, "⑥ 頁面 JS 完全沒有碰 classList / className");
  ok(js.touchesStyle === false, "⑥ 頁面 JS 完全沒有碰 .style");

  /* ── ⑦ 雙主題：切換後角色色真的換了一整套 ─────────────── */
  const themes = await cdp.evaluate(`
    (() => {
      const read = () => {
        const cs = getComputedStyle(document.documentElement);
        return ['--vf-danger','--vf-success','--vf-accent','--vf-bg-default']
          .map(v => cs.getPropertyValue(v).trim());
      };
      document.documentElement.dataset.colorScheme = 'dark';
      const dark = read();
      document.documentElement.dataset.colorScheme = 'light';
      const light = read();
      return { dark, light };
    })()
  `);
  ok(themes.dark.every((v, i) => v !== themes.light[i]),
    `⑦ 四個角色色在兩個主題下全部不同（dark=${themes.dark[0]} light=${themes.light[0]}）`);
  ok(themes.dark.every(Boolean) && themes.light.every(Boolean),
    "⑦ 兩個主題的變數都有值（沒有一邊是空的）");

  console.log(fails ? `\n🔴 ${fails} 項未過` : "\n✅ 全部通過");
} catch (e) {
  console.error("執行錯誤：", e.message);
  fails++;
} finally {
  try { await cdp.close(); } catch {}
}
process.exit(fails ? 1 : 0);
