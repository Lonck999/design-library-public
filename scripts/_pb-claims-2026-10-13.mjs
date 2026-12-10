#!/usr/bin/env node
/* 2026-10-13 paint-budget 主張驗證：開真瀏覽器量 computed ＋ 實際幾何
 *
 * 🔴 為什麼不能只量「規則存在嗎」：本維度的三種失敗模式全部是靜默的
 *   ① `auto` 沒配佔位值     → 捲軸抽動，CSS 完全合法不報錯
 *   ② 佔位值猜太小／太大     → 捲動時版面跳，只在長頁面看得出來
 *   ③ `hidden` 當 display:none → 盒子還佔版面（hidden 只是不算內容）
 *   ⇒ 三種在 CSSOM 裡都看起來正常。必須量 computed ＋ 幾何。
 *
 * 🔴 每一條主張都配**反向斷言**，不只正向 ——
 *   只驗一個方向的話，「全站都是 auto」或「全站都是 visible」
 *   會整組通過（chain-brake 的教訓）。
 *
 * 用法：node scripts/_pb-claims-2026-10-13.mjs
 * exit 0 = 全部成立；exit 1 = 有主張失敗
 */
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(import.meta.dirname, "..");
const HOME = pathToFileURL(join(ROOT, "bundles/paint-budget/examples/home.html")).href;
const KIT  = pathToFileURL(join(ROOT, "bundles/paint-budget/examples/ui-kit.html")).href;
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9700 + (process.pid % 200);
const profile = mkdtempSync(join(tmpdir(), "pb-claims-"));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--allow-file-access-from-files",
  "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });

/* 🔴 exit handler（scripts/LESSONS.md §十三：55 支 spawn Chrome 的 .mjs
 *    全無 handler ⇒ 永生瀏覽器且完全靜默，實測 75 行程 / 10.7GB）。
 * 🔴 錯誤必須印 stack，不可只 exit(1) —— 本輪 _pb-hygiene 第一次跑
 *    就踩到：exit=1 但 stdout 完全空白，看起來像「沒抓到」。 */
let killed = false;
const reap = () => { if (!killed) { killed = true; try { chrome.kill("SIGKILL"); } catch {} } };
process.on("exit", reap);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { reap(); process.exit(1); });
process.on("uncaughtException", (e) => { console.error("🔴 uncaught:", e?.stack || e); reap(); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error("🔴 unhandled:", e?.stack || e); reap(); process.exit(1); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await sleep(250); }
  }
  throw new Error("Chrome DevTools 沒起來");
}
const sock = new WebSocket(await wsUrl());
await new Promise((r, j) => { sock.onopen = r; sock.onerror = () => j(new Error("CDP 連線失敗")); });
let id = 0; const pend = new Map();
sock.onmessage = (e) => {
  const m = JSON.parse(e.data.toString());
  if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
};
const cmd = (method, params = {}, sid) =>
  new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej });
    sock.send(JSON.stringify({ id: i, method, params, ...(sid ? { sessionId: sid } : {}) })); });

/* 🔴 Browser 層的 WebSocket 不吃 Page.*／Runtime.* —— 必須先建 target 並 attach */
const { targetId } = await cmd("Target.createTarget", { url: "about:blank" });
const { sessionId } = await cmd("Target.attachToTarget", { targetId, flatten: true });
const S = (m, p) => cmd(m, p, sessionId);
await S("Runtime.enable"); await S("Log.enable"); await S("Page.enable");

async function evalIn(expr) {
  const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600));
  return r.result.value;
}
async function open(url, opts = {}) {
  await S("Emulation.setDeviceMetricsOverride", {
    width: opts.w ?? 1440, height: opts.h ?? 900, deviceScaleFactor: 1, mobile: false });
  await S("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-color-scheme", value: opts.scheme ?? "light" },
      { name: "prefers-reduced-motion", value: opts.motion ?? "no-preference" },
      { name: "forced-colors", value: opts.forced ?? "none" },
    ],
  });
  await S("Page.navigate", { url });
  await sleep(1600);
}

const say = (s) => s.replace(/\s+/g, " ").trim();

/* ════════════════════════════════════════════════════════════
   量測
   ════════════════════════════════════════════════════════════ */

const PROBE = `(() => {
  const g = (sel) => document.querySelector(sel);
  const cs = (el) => el ? getComputedStyle(el) : null;
  const geo = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top) }; };
  const pick = (el) => { const s = cs(el); if (!s) return null;
    return { cv: s.contentVisibility, cis: s.containIntrinsicSize, contain: s.contain,
             willChange: s.willChange, transform: s.transform, transition: s.transitionDuration,
             display: s.display, visibility: s.visibility,
             overscroll: s.overscrollBehaviorX + ' ' + s.overscrollBehaviorY,
             border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor,
             bg: s.backgroundColor, color: s.color, outline: s.outlineWidth + ' ' + s.outlineColor };
  };

  /* 五個量級各取一個真實節點 */
  const band    = g('.pb-defer--band');
  const article = g('.pb-defer--article');
  const group   = g('.pb-defer--group');
  const pane    = g('.pb-carousel__pane.pb-defer--pane');
  const micro   = g('.pb-defer--micro');
  const stash   = g('.pb-stash');
  const pane1   = g('.pb-carousel__pane:not(.pb-defer)');

  /* 🔴 「真的被跳過了嗎」：auto 的元素在視窗外時，其子樹不算版面 ——
        可觀測的訊號是 scrollHeight 為 0（內容沒佈局）。
        ⚠️ 不可只看 cv === 'auto'（那是宣告），要看它是否真的省了工作。*/
  const skipState = (el) => el ? {
    cv: cs(el).contentVisibility,
    childCount: el.children.length,
    scrollH: el.scrollHeight,
    offsetH: el.offsetHeight,
    /* 內容未佈局時，子元素的 rect 全為 0 */
    firstChildH: el.firstElementChild ? Math.round(el.firstElementChild.getBoundingClientRect().height) : null,
  } : null;

  /* 本份宣稱「不用 JS 做虛擬捲動」—— 量它 */
  const jsSrc = [...document.scripts].map(s => s.textContent || '').join('');

  return {
    url: location.href, docH: document.documentElement.scrollHeight,
    vw: innerWidth, vh: innerHeight,
    band: pick(band), bandGeo: geo(band), bandSkip: skipState(band),
    article: pick(article), articleGeo: geo(article),
    group: pick(group), groupGeo: geo(group),
    pane: pick(pane), paneGeo: geo(pane), pane1: pick(pane1),
    micro: pick(micro), microGeo: geo(micro),
    stash: pick(stash), stashGeo: geo(stash),
    carousel: pick(g('.pb-carousel')),
    drawer: pick(g('.pb-drawer')),
    btn: pick(g('.pb-btn')), btnPrimary: pick(g('.pb-btn--primary')),
    card: pick(g('.pb-card')), panel: pick(g('.pb-panel')),
    darkBand: pick(g('.pb-band--dark')),
    /* readout 由瀏覽器事件驅動，不是 JS 自己算 */
    readout: {
      deferred: g('[data-pb-label="deferred"]')?.getAttribute('data-pb-value') ?? null,
      skipped:  g('[data-pb-label="skipped"]')?.getAttribute('data-pb-value') ?? null,
      rendered: g('[data-pb-label="rendered"]')?.getAttribute('data-pb-value') ?? null,
    },
    deferTotal: document.querySelectorAll('.pb-defer').length,
    deferWithoutBudget: [...document.querySelectorAll('.pb-defer')]
      .filter(el => { const v = getComputedStyle(el).containIntrinsicSize;
                      return !v || v === 'none'; }).length,
    /* 🔴 真的被瀏覽器跳過的那些（data-pb-state 由
          contentvisibilityautostatechange 事件寫上去，不是我判斷的）。
       ⚠️ budget 從 computed 的 containIntrinsicSize 裡取 block 方向那個數，
          形式是 "auto 1px auto 1000px" ⇒ 取最後一個長度。 */
    skippedList: [...document.querySelectorAll('.pb-defer')]
      .filter(el => el.getAttribute('data-pb-state') === 'skipped')
      .map(el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
        const nums = (s.containIntrinsicSize || '').match(/[\\d.]+px/g) || [];
        return { cls: el.className.replace(/pb-band[^ ]*/g, '').replace(/\\s+/g, ' ').trim().slice(0, 40),
                 h: Math.round(r.height),
                 budget: nums.length ? Math.round(parseFloat(nums[nums.length - 1])) : null }; }),
    api: typeof window.PaintBudget,
    jsHasIO: /IntersectionObserver/.test(jsSrc),
    jsHasScrollTop: /\\.scrollTop/.test(jsSrc),
  };
})()`;

/* 捲到底再回頂，讓 auto 的區塊都被算過一次（觸發 state change 事件） */
const SCROLL = `(async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,70));}await new Promise(r=>setTimeout(r,400));scrollTo(0,0);await new Promise(r=>setTimeout(r,500));return document.body.scrollHeight;})()`;

/* ════════════════════════════════════════════════════════════ */

const results = [];
const check = (n, title, ok, detail) => {
  results.push({ n, title, ok: !!ok, detail: say(String(detail)) });
  console.log(`  ${ok ? "✅" : "🔴"} ${n}. ${title}\n       ${say(String(detail))}`);
};

console.log("══════ paint-budget 主張驗證 ══════\n");

/* ── 第一輪：桌機 1440×900、未捲動 ──────────────────────────── */
await open(HOME, { w: 1440 });
const A = await evalIn(PROBE);

/* 🔴 捲動一輪必須放在主張 4/5 之前 —— 它們要的是
      「瀏覽器已經對每一塊做過決定」之後的狀態。
   ⚠️ 第一版把捲動放在主張 12，於是 4/5 量的是「頁面剛載入」，
      那時 auto 的區塊還沒發過任何 state change 事件。 */
const docH = await evalIn(SCROLL);
const B = await evalIn(PROBE);

check(1, "每一個 .pb-defer 都有佔位值（失敗模式①的防線）",
  A.deferTotal >= 5 && A.deferWithoutBudget === 0,
  `.pb-defer 共 ${A.deferTotal} 個，其中 contain-intrinsic-size 為 none 的有 ${A.deferWithoutBudget} 個（必須是 0）`);

/* 🔴 反向斷言：五個量級必須真的不同，否則 token 沒生效
      ⚠️ 只驗「都有值」的話，五個都是同一個值也會通過，
         而那等於 token 收斂失敗（五種內容量級被壓成一種）。 */
const budgets = [A.band?.cis, A.article?.cis, A.group?.cis, A.pane?.cis, A.micro?.cis];
const uniq = new Set(budgets.filter(Boolean));
check(2, "🔴 五個量級的佔位值真的互不相同（反向斷言：token 有生效）",
  uniq.size === 5,
  `band=${A.band?.cis} / article=${A.article?.cis} / group=${A.group?.cis} / pane=${A.pane?.cis} / micro=${A.micro?.cis} ⇒ 相異 ${uniq.size} 種`);

check(3, "佔位值對得上 tokens/scale.css 的五個量級",
  /1000px/.test(A.band?.cis || "") && /1500px/.test(A.article?.cis || "") &&
  /250px/.test(A.group?.cis || "") && /240px/.test(A.pane?.cis || "") &&
  /100px/.test(A.micro?.cis || ""),
  `1000/1500/250/240/100 ⇒ ${budgets.join(" | ")}`);

/* 🔴 這條是本份的命脈：content-visibility 必須真的在跳過工作，
      不是只宣告了。

   ⚠️ 第一版我固定抓 `.pb-defer--band` 當樣本並斷言它被跳過 ——
      **那是錯的量法**，而它一開始就紅，所以差點被我當成 bundle 壞掉。
      根因（`_pb-diag-2026-10-13.mjs` 實測六個節點的位置）：
      瀏覽器對 `auto` 有一圈 **viewport margin**（約 50% 視窗高），
      落在那圈裡的區塊**不會**被跳過；而本範例頁只有約 3900px 高，
      哪幾塊落在圈外取決於視窗高與內容長度。
      🔴 所以判準必須是「**存在**真的被跳過的區塊」，
      而不是「**某個特定**區塊被跳過」。

   ✅ 正解：捲到底再回頂（讓每塊都被算過一次、事件都發過），
      然後問 DOM「現在 data-pb-state=skipped 的有幾個」——
      那個屬性是**瀏覽器發出的事件**寫上去的，不是我判斷的。 */
const skippedNow = B.skippedList || [];
check(4, "🔴 content-visibility: auto 真的在跳過工作（不只是宣告）",
  skippedNow.length > 0,
  `捲動一輪後真的被瀏覽器跳過的區塊有 ${skippedNow.length} 個：` +
  skippedNow.map((s) => `${s.cls}(h=${s.h}px)`).join("、") +
  `；⚠️ 判準是「存在被跳過的」而非「某一塊被跳過」——auto 有約 50% 視窗的 margin`);

/* 🔴 反向斷言：佔位值真的撐出高度，不是塌成 0（失敗模式①）。

   ⚠️ 這條斷言改過兩次，兩次都是**判準錯不是 bundle 錯**，記下來：

   第一版：「`.pb-defer--band` 高度 > 500」⇒ 量到 295px 紅。
      根因：那塊沒被跳過（auto 有約 50% 視窗的 margin），
      295 是**內容算出來的真高**，不是佔位值。

   第二版：「被跳過的區塊高度 === 佔位值」⇒ 0/4 相符，全紅。
      根因有兩層，都由 `_pb-cis-2026-10-13.mjs` 的最小夾具量出來：
        ① **佔位值管 content box，不含 padding** ——
           `1px 250px` ＋ `padding: 48px 0` 的盒高是 **346px**
        ② 🔴 **被算過一次之後，佔位值就不再生效** ——
           同一元素捲過去再回來，盒高從 250px 變成真實的 500px
      ⇒ 而驗證器是「先捲一輪再量」，所以量到的必然是真實高度，
        永遠不等於佔位值。**那個判準在這個時序下不可能成立。**

   ✅ 第三版（本版）：拿一個**決定性夾具**量 —— 把 `.pb-defer--band`
      放在 8000px 的 spacer 之後，那個位置不可能落在任何 relevance 區域內，
      所以佔位值必然在生效。夾具 `@import` 的是 **bundle 自己的 styles.css**，
      驗的是本份的 token 不是規格本身。

   ⚠️ 第三版前兩次嘗試都失敗，兩個失敗都值得記：

   (a) 用 `data-pb-state === 'skipped'` 篩 ⇒ 回「0 塊」。
       🔴 那個屬性的**初值是 `rendered`**（JS 掛事件時設的），
          事件要等瀏覽器改變決定才發 ——
          **拿 JS 寫的屬性當「瀏覽器現在的狀態」是錯的來源**。

   (b) 改用幾何代理「top > 1.5×vh ⇒ 必然被跳過」⇒ 3/6，仍紅。
       🔴 代理是錯的：實測 top=1734 的區塊 contentH=199（真實內容高），
          代表 Chrome 的 relevance 區域比 1.5×vh 大很多。
       ⚠️ **而這次失敗救了一個更糟的錯**：`.pb-defer--group`
          量到 contentH=**252** 而佔位值是 **250** ——
          如果我當時把判準放寬成「差 5px 內算過」，它會通過，
          而它通過的理由是**真實內容剛好 252px**，
          跟佔位值一點關係都沒有（G-75：用錯的理由通過測試）。 */
const DECISIVE = join(tmpdir(), "pb-decisive.html");
writeFileSync(DECISIVE, `<!DOCTYPE html><html><head>
<link rel="stylesheet" href="${pathToFileURL(join(ROOT, "bundles/paint-budget/styles.css")).href}">
<style>.sp{height:8000px}</style></head><body>
<div class="sp"></div>
<section class="pb-defer pb-defer--band"    id="d1"><p>x</p></section>
<section class="pb-defer pb-defer--article" id="d2"><p>x</p></section>
<section class="pb-defer pb-defer--group"   id="d3"><p>x</p></section>
<section class="pb-defer pb-defer--pane"    id="d4"><p>x</p></section>
<section class="pb-defer pb-defer--micro"   id="d5"><p>x</p></section>
<section class="pb-defer"                   id="d6"><p>x</p></section>
<div class="sp"></div></body></html>`);
await open(pathToFileURL(DECISIVE).href, { w: 1440 });
const V = await evalIn(`(() => ['d1','d2','d3','d4','d5','d6'].map(k => {
  const el = document.getElementById(k); const s = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const nums = (s.containIntrinsicSize || '').match(/[\\d.]+px/g) || [];
  return { id: k, cls: el.className.replace('pb-defer ','') || 'pb-defer（無 modifier）',
    cv: s.contentVisibility, top: Math.round(r.top),
    contentH: Math.round(r.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)),
    budget: nums.length ? Math.round(parseFloat(nums[nums.length-1])) : null }; }))()`);
const vMatch = V.filter((s) => s.contentH === s.budget && s.cv === "auto");
check(5, "🔴 反向斷言：佔位值真的撐出高度（決定性夾具，8000px 之外）",
  V.length === 6 && vMatch.length === 6,
  V.map((s) => `${s.cls}: contentH=${s.contentH} vs 佔位 ${s.budget} ${s.contentH === s.budget ? "✅" : "🔴"}`).join("；") +
  `（${vMatch.length}/6；🔴 判準必須是精確相等不可放寬 —— 放寬會讓「真實內容剛好接近佔位值」的區塊用錯的理由通過）`);

/* 🔴 第 6 個樣本（`d6`，只有 .pb-defer 沒有 modifier）是負向控制逼出來的：
   植入①（拿掉基底規則的 contain-intrinsic-size）第一次跑**沒有鑑別力**，
   因為 examples 裡六個 defer **全都帶 modifier** ⇒ 基底的值從未生效。
   ⚠️ 依「植入全綠有三種解釋」的判準，那屬於第③種
      （那行對這個情境本來就冗餘），不是斷言不夠。
   ✅ 但基底規則**不是冗餘的** —— 它是給「只寫 .pb-defer」的使用者的安全網，
      所以正確的修法是補一個真的走那條路的樣本，而不是刪掉那行。 */

/* ── stash：hidden 的三個性質 ───────────────────────────────
   🔴 必須在**小螢幕**量 —— 桌機寬度下抽屜是刻意攤平的（主張 13）。
   ⚠️ 第一版在 1440 量，於是量到的是攤平後的狀態；而修好 bundle 的
      載入順序 bug 之後，那些斷言會從「紅」變成「量錯對象但剛好綠」，
      那比紅更危險。 */
await open(HOME, { w: 700 });
const N = await evalIn(PROBE);

check(6, "🔴 .pb-stash 用 content-visibility: hidden 而非 display: none",
  N.stash?.cv === "hidden" && N.stash?.display !== "none" && N.stash?.visibility !== "hidden",
  `小螢幕 cv=${N.stash?.cv} display=${N.stash?.display} visibility=${N.stash?.visibility}`);

/* 🔴 反向斷言：hidden 的盒子仍佔版面。
   ⚠️ 第一版斷言 `transform !== "none"` —— **那條沒有鑑別力**：
      盒子寬度收成 0 時 `translateX(100%)` 解出 0，
      computed 變成 `matrix(1,0,0,1,0,0)`，而它**不等於字串 "none"**
      ⇒ 斷言照樣通過，而抽屜其實沒有被推出去。
   ✅ 改成斷言矩陣的 **tx 真的非 0**（第 5 個數字），那才是「推出去了」。 */
const tx = (m) => { const n = (m || "").match(/matrix\(([^)]+)\)/); 
  return n ? parseFloat(n[1].split(",")[4]) : 0; };
check(7, "🔴 反向斷言：hidden 的盒子仍佔版面且真的被推出畫面（tx ≠ 0）",
  N.stashGeo && N.stashGeo.w > 0 && Math.abs(tx(N.stash?.transform)) > 1,
  `盒子 ${N.stashGeo?.w}×${N.stashGeo?.h}（w>0 ⇒ 盒子還在）` +
  `transform=${N.stash?.transform} ⇒ tx=${tx(N.stash?.transform)}px` +
  `（🔴 不可只驗 !== "none"：寬度 0 時單位矩陣也會通過）`);

check(8, ".pb-stash 配 contain: layout（fixed 抽屜的版面不外溢）",
  /layout/.test(N.stash?.contain || ""),
  `contain=${N.stash?.contain}`);

check(9, "hidden 可搭 transition（display:none 做不到的那一點）",
  parseFloat(N.stash?.transition || "0") > 0,
  `transition-duration=${N.stash?.transition}`);

/* ── 輪播：相鄰兄弟選擇器排除第一頁 ────────────────────────── */
check(10, "🔴 反向斷言：輪播第一頁不延後（只有第二頁之後才 auto）",
  A.pane1 && A.pane1.cv !== "auto" && A.pane?.cv === "auto",
  `第1頁 cv=${A.pane1?.cv}（必須非 auto）／第2頁起 cv=${A.pane?.cv}`);

/* ── JS 的職責邊界 ──────────────────────────────────────────
   🔴 第一版用 `[...document.scripts].map(s => s.textContent)` 掃原始碼 ——
      **那條斷言完全沒有鑑別力**，而它一直是綠的所以看不出來。
      根因：本 bundle 的 JS 是 `<script src="...">`（外部檔），
      而外部 script 的 `textContent` 是**空字串**。
      ⇒ `jsHasIO` 永遠 false，不管 JS 裡寫了什麼。
   ⚠️ 負向控制的植入⑧（真的加一個 IntersectionObserver）
      照樣 20/20 通過，才讓這個問題現形 ——
      🔴 **一個永遠為真的斷言，在報表上跟一個通過的斷言長得一模一樣。**

   ✅ 正解兩層：
      ① 直接從磁碟讀那支 JS 的原始碼來掃（Node 側，精確）
      ② 🔴 順便驗 bundle 自己的紅線函式**真的會 throw** ——
         光是「原始碼乾淨」不夠，那條防線本身也要被測到。 */
const jsSrc = readFileSync(join(ROOT, "bundles/paint-budget/components/components.bundle.js"), "utf8");
/* 🔴 兩層都要剝，缺一層這條就會把對的報成錯的：
   ① **註解** —— 本檔的註解裡刻意寫了「❌ 不用 IntersectionObserver」
      這類說明文字。⚠️ 這與本 repo 既有的教訓同型：
      「grep 不懂註解，所以註解寫得越詳細的檔案看起來越像在用那個東西」。
   ② `forbidden` 清單本身（它必然含有那些字串）。
      ⚠️ 第一版 regex 寫 `const forbidden` 而檔案裡是 `var forbidden`
         ⇒ 沒剝到 ⇒ 旗標 true ⇒ 紅。
   🔴 所以多加一個 `stripped` 斷言：剝除必須真的發生 ——
      否則「剝除失效」會偽裝成「程式碼違規」。 */
const jsNoComment = jsSrc
  .replace(/\/\*[\s\S]*?\*\//g, " ")
  .replace(/^\s*\/\/.*$/gm, " ");
const jsBody = jsNoComment.replace(/(?:var|const|let)\s+forbidden\s*=\s*\[[\s\S]*?\];/, "");
const stripped = jsBody.length < jsNoComment.length && jsNoComment.length < jsSrc.length;
const jsHasIO = /\bIntersectionObserver\b/.test(jsBody);
const jsHasScrollTop = /\.scrollTop\b/.test(jsBody);
const guardThrows = await evalIn(`(() => { try {
  window.PaintBudget.assertNoManualVirtualisation(
    'x; new IntersectionObserver(f); new IntersectionObserver(g);');
  return 'no-throw';
} catch (e) { return 'threw'; } })()`);
/* 🔴 反向：乾淨的原始碼不可觸發 throw（「永遠都響」也是壞的） */
const guardSilent = await evalIn(`(() => { try {
  window.PaintBudget.assertNoManualVirtualisation('const a = 1; updateCounters(doc);');
  return 'silent';
} catch (e) { return 'threw'; } })()`);

check(11, "🔴 JS 不做虛擬捲動，且紅線函式兩個方向都對",
  A.api === "object" && stripped && jsHasIO === false && jsHasScrollTop === false &&
  guardThrows === "threw" && guardSilent === "silent",
  `原始碼掃描（磁碟讀 ${jsSrc.length} 字元，剝除 forbidden 清單=${stripped}）：` +
  `IntersectionObserver=${jsHasIO}、.scrollTop=${jsHasScrollTop}（兩者須 false）；` +
  `紅線函式：違規碼→${guardThrows}（須 threw）、乾淨碼→${guardSilent}（須 silent）` +
  `；🔴 不可用 document.scripts 的 textContent 掃 —— 外部 script 它是空的`);

check(12, "🔴 預算顯示器由瀏覽器事件更新（不是 JS 自己判斷可見性）",
  B.readout.deferred && B.readout.deferred !== "—" && Number(B.readout.deferred) === B.deferTotal,
  `捲動一輪（docH=${docH}）後 deferred=${B.readout.deferred}（DOM 實數 ${B.deferTotal}）` +
  `skipped=${B.readout.skipped} rendered=${B.readout.rendered}`);

/* ── 大螢幕：原站的「關掉」行為（本輪抓到真 bug 的那兩條） ──── */
check(13, "🔴 大螢幕（≥45em）抽屜攤平：cv 轉 visible 且 tx 歸 0",
  A.drawer?.cv === "visible" && Math.abs(tx(A.drawer?.transform)) < 1 && A.drawer?.display === "flex",
  `cv=${A.drawer?.cv} transform=${A.drawer?.transform}（tx=${tx(A.drawer?.transform)}）display=${A.drawer?.display}` +
  `；🔴 本輪真的紅過：cv 的「關」原本寫在 components.css，被後載入的 budget.css 蓋掉`);

check(14, "🔴 反向斷言：小螢幕（<45em）抽屜仍是 hidden ＋ 推出畫面",
  N.drawer?.cv === "hidden" && Math.abs(tx(N.drawer?.transform)) > 1,
  `cv=${N.drawer?.cv} tx=${tx(N.drawer?.transform)}px（若兩邊都一樣就是 media query 沒生效）`);

/* ── reduced-motion ────────────────────────────────────── */
await open(HOME, { motion: "reduce" });
const E = await evalIn(PROBE);
check(15, "reduced-motion 下 will-change 歸還、transition 關掉",
  E.stash?.willChange === "auto" && parseFloat(E.stash?.transition || "1") < 0.05,
  `will-change=${E.stash?.willChange} transition=${E.stash?.transition}`);

check(16, "🔴 反向斷言：reduced-motion 不可關掉 content-visibility（它不是動畫）",
  E.band?.cv === "auto" && E.deferWithoutBudget === 0,
  `reduce 下 .pb-defer--band cv=${E.band?.cv}（仍須 auto）、無佔位值者 ${E.deferWithoutBudget} 個`);

/* ── forced-colors ─────────────────────────────────────── */
await open(HOME, { forced: "active" });
const F = await evalIn(PROBE);
check(17, "🔴 forced-colors 下 containment 行為不變（它與顏色無關）",
  F.band?.cv === "auto" && /1000px/.test(F.band?.cis || ""),
  `cv=${F.band?.cv} cis=${F.band?.cis}`);

/* 🔴 第一版斷言 `borderTopWidth > 0` —— **沒有鑑別力**：
      `.pb-card` 在一般模式下本來就有 `border-top: 1px solid var(--pb-rule)`，
      所以那個寬度永遠 > 0，不管 forced-colors 區塊寫了什麼。
   ⚠️ 負向控制的植入⑩（整個拿掉 forced-colors 的邊界規則）
      照樣 20/20 通過，才讓這件事現形。
   ✅ 正解：驗邊框**顏色真的被換成系統色** —— 那才是這條防線的內容。
      forced-colors 下 `CanvasText` 在 Chrome headless 解成
      `rgb(0, 0, 0)`（淺色系統色盤），而一般模式是 `--pb-rule` #DDDDDD。
      🔴 所以判準是「兩個模式的邊框顏色必須不同，且高對比側等於系統色」。 */
const cardBorderNormal = A.card?.border || "";
const cardBorderForced = F.card?.border || "";
const panelBorderForced = F.panel?.border || "";
check(18, "🔴 forced-colors 下卡片／面板的邊框顏色真的換成系統色",
  cardBorderForced !== cardBorderNormal &&
  /rgb\(0, 0, 0\)|canvastext/i.test(cardBorderForced) &&
  /rgb\(0, 0, 0\)|canvastext/i.test(panelBorderForced),
  `card 一般模式=${cardBorderNormal}／高對比=${cardBorderForced}；panel 高對比=${panelBorderForced}` +
  `；🔴 不可只驗 border-width > 0 —— 卡片在一般模式本來就有 1px 邊框，那條斷言永遠為真`);

/* ── 雙主題：驗過的不是採信的 ──────────────────────────────
   🔴 theme-modes.json 報 dualTheme:false，但 KNOWN-ISSUES
      2026-09-25/10-02/10-03 三條記錄說那個旗標不可當證據。
      所以強制兩輪量 computed —— 本份宣稱**單一主題**，
      所以這裡要證明的是「兩輪真的一樣」。 */
await open(KIT, { scheme: "light" });
const L = await evalIn(PROBE);
await open(KIT, { scheme: "dark" });
const K = await evalIn(PROBE);
check(19, "🔴 單一主題是驗過的：強制 dark 後色值不變（忠實還原，非漏做）",
  L.btn?.color === K.btn?.color && L.card?.bg === K.card?.bg,
  `light btn color=${L.btn?.color} / dark=${K.btn?.color}；light card bg=${L.card?.bg} / dark=${K.card?.bg}`);

/* ── 反向斷言：量測器自己要有鑑別力 ───────────────────────── */
check(20, "🔴 尺沒壞：量測器量得到非預設的 containment 值",
  A.band?.cv === "auto" && A.btn?.cv === "visible",
  `.pb-defer--band cv=auto 而 .pb-btn cv=${A.btn?.cv}（若全部回 visible 就是量測器壞了，G-71）`);

/* ════════════════════════════════════════════════════════════ */
const pass = results.filter((r) => r.ok).length;
console.log(`\n══════ ${pass}/${results.length} ══════`);
if (pass < results.length) {
  console.log("\n失敗的主張：");
  for (const r of results.filter((x) => !x.ok)) console.log(`  🔴 ${r.n}. ${r.title}\n     ${r.detail}`);
}
sock.close(); reap();
process.exit(pass === results.length ? 0 : 1);
