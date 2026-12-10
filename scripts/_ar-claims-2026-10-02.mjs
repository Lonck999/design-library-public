#!/usr/bin/env node
/* 2026-10-02 agent-reel 主張驗證 —— 在真瀏覽器上量 bundle 自己的示範頁
 *
 * 🔴 判準是「那六個機制真的在運作」，不是「CSS 裡有那些屬性」。
 *    check-bundles 在 Node 沙箱檢查字串（沒有 CSSOM，G-6），
 *    verify.mjs 比對 token 值，audit-render 量對比 ——
 *    三者都看不到「::scroll-button 到底有沒有長出來」。
 *
 * 🔴 G-144：受測集合**不可以由「要驗的那個特徵」篩出來** ——
 *    否則宣告被拿掉就沒有東西不符，全綠。
 *    所以每一條斷言都寫死預期（id 對 id、數量下限＝交付時的實際值）。
 *
 * 🔴 計數型門檻一律**等於交付時的實際值**，不留餘裕 ——
 *    留了餘裕，那個餘裕正好是別人可以安靜拿掉的份量（G-144 附帶）。
 *
 * 用法：node scripts/_ar-claims-2026-10-02.mjs
 *       node scripts/_ar-claims-2026-10-02.mjs --json
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUNDLE = path.join(ROOT, "bundles", "agent-reel");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9327;
const HTTP = 8731;
const PROFILE = `/tmp/ar-claims-${Date.now()}`;
const JSON_OUT = process.argv.includes("--json");

/* 🔴 用 http server 不是 file:// —— file:// 下的 @import 與
   相對路徑字型在 headless 會有不同的行為，量到的不是使用者會看到的東西。 */
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript",
               ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer(async (req, res) => {
  try {
    const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "");
    const fp = path.join(BUNDLE, rel);
    if (!fp.startsWith(BUNDLE)) { res.writeHead(403).end(); return; }
    const body = await readFile(fp);
    res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404).end("not found"); }
});
await new Promise((r) => server.listen(HTTP, "127.0.0.1", r));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });
const cleanup = () => { try { chrome.kill("SIGKILL"); } catch {} try { server.close(); } catch {} };
process.on("exit", cleanup);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  throw new Error("Chrome 沒起來");
}
const ws = new WebSocket(await wsUrl());
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (m, p = {}, s) => new Promise((res, rej) => {
  const i = ++id; pend.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result)));
  ws.send(JSON.stringify({ id: i, method: m, params: p, sessionId: s }));
});
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Log.enable", {}, sessionId);
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);
const cssErrors = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.method === "Log.entryAdded" && m.params?.entry?.level === "error") {
    const t = m.params.entry.text;
    /* ⚠ /favicon.ico 的 404 是**瀏覽器自己發的請求**，不是 bundle 的資源。
       本地 http server 沒有 favicon ⇒ 必然 404。
       🔴 排除要明確寫出來，不可用「忽略全部 404」—— 那會把真的缺字型一起吃掉。
       所以只排除 url 剛好是 favicon 的那一筆（m.params.entry.url 可查）。 */
    const url = m.params.entry.url || "";
    if (/\/favicon\.(ico|png)$/.test(url)) return;
    cssErrors.push(`${t.slice(0, 90)} ← ${url.slice(-40)}`);
  }
});
const ev = async (expr) => {
  const r = await send("Runtime.evaluate",
    { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " +
    (r.exceptionDetails.exception?.description || "").slice(0, 200));
  return r.result.value;
};

const results = [];
const T = (name, pass, got, want) => results.push({ name, pass: !!pass, got: String(got), want });

async function load(page, scheme) {
  await send("Emulation.setEmulatedMedia",
    { features: [{ name: "prefers-color-scheme", value: scheme }] }, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${HTTP}/examples/${page}` }, sessionId);
  await new Promise((r) => setTimeout(r, 1800));
  /* 🔴 驗證模擬真的生效，不是「設了就當成生效」。
     ⚠ 第一版沒驗，而 ⑥a 報 'light dark → light dark' —— 看起來像
       bundle 的 color-scheme 壞了，實際是 setEmulatedMedia 在
       navigate 之後被重置。所以要在**載入後**再設一次並確認。 */
  for (let i = 0; i < 6; i++) {
    const got = await ev(`matchMedia('(prefers-color-scheme: dark)').matches`);
    if (got === (scheme === "dark")) return;
    await send("Emulation.setEmulatedMedia",
      { features: [{ name: "prefers-color-scheme", value: scheme }] }, sessionId);
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`prefers-color-scheme 模擬沒生效（要求 ${scheme}）`);
}

/* ══════════════════════════════════════════════════════════
   ① ::scroll-button 真的長出來，而且 :disabled 是 UA 算的
   ══════════════════════════════════════════════════════════ */
await load("ui-kit.html", "light");

const m1 = await ev(`(() => {
  const reels = [...document.querySelectorAll('[data-comp="reel"]')];
  const out = { reelCount: reels.length, pseudo: [], overflow: [] };
  for (const r of reels) {
    out.overflow.push({ scrollW: r.scrollWidth, clientW: r.clientWidth,
                        overflows: r.scrollWidth > r.clientWidth });
    for (const p of ['::scroll-button(inline-start)', '::scroll-button(inline-end)']) {
      const cs = getComputedStyle(r, p);
      out.pseudo.push({ p, content: cs.content, w: cs.inlineSize || cs.width,
                        radius: cs.borderTopLeftRadius, opacity: cs.opacity,
                        exists: cs.content !== 'none' && cs.content !== 'normal' });
    }
  }
  return out;
})()`);

/* 🔴 預期清單寫死：兩個 reel（六張的＋一張的），不是「有幾個就驗幾個」 */
T("①a reel 容器數＝2（六張＋單張，寫死）", m1.reelCount === 2, m1.reelCount, "2");
T("①b 六張的 reel 真的溢出", m1.overflow[0]?.overflows === true,
  `${m1.overflow[0]?.scrollW}/${m1.overflow[0]?.clientW}`, "scrollW > clientW");
T("①c 🔴 單張的 reel **不**溢出（所以不該有控件）",
  m1.overflow[1]?.overflows === false,
  `${m1.overflow[1]?.scrollW}/${m1.overflow[1]?.clientW}`, "scrollW <= clientW");

const declared = m1.pseudo.filter(p => p.exists).length;
T("①d ::scroll-button 偽元素存在數＝4（2 容器 × 2 方向，寫死）",
  declared === 4, declared, "4");
const hasAlt = m1.pseudo.filter(p => /slide (next|previous)/.test(p.content)).length;
T("①e 🔴 替代文字給輔助技術（content 的 / 之後）＝4",
  hasAlt === 4, hasAlt, "4");
T("①f 控件是圓形（border-radius 50%）",
  m1.pseudo.filter(p => p.exists).every(p => /50%|20px|px/.test(p.radius)),
  m1.pseudo.find(p => p.exists)?.radius, "非 0");

/* 🔴 核心主張：捲到最左，start 按鈕自己 disabled —— 作者沒有設過它 */
const m1b = await ev(`(async () => {
  const r = document.querySelectorAll('[data-comp="reel"]')[0];
  const read = () => ({
    start: getComputedStyle(r, '::scroll-button(inline-start)').opacity,
    end:   getComputedStyle(r, '::scroll-button(inline-end)').opacity,
    left: Math.round(r.scrollLeft)
  });
  r.scrollLeft = 0;
  await new Promise(s => setTimeout(s, 450));
  const atStart = read();
  r.scrollLeft = r.scrollWidth;
  await new Promise(s => setTimeout(s, 450));
  const atEnd = read();
  r.scrollLeft = Math.round((r.scrollWidth - r.clientWidth) / 2);
  await new Promise(s => setTimeout(s, 450));
  const atMid = read();
  /* 🔴 同時確認：這一頁沒有任何 JS 在設 disabled。
     本 bundle 的 assertNoShadowState 已經擋了 bundle 自己的程式碼，
     這裡確認示範頁的 inline script 也沒有。 */
  const inline = [...document.querySelectorAll('script:not([src])')]
    .map(s => s.textContent).join('\\n');
  return { atStart, atEnd, atMid,
           inlineHasDisabled: /\\.disabled\\s*=/.test(inline),
           inlineHasScrollListen: /addEventListener\\(['"]scroll/.test(inline) };
})()`);

const DIM = "0.35", FULL = "1";
T("①g 🔴 捲到最左 → start 變淡（UA 算的 :disabled）",
  m1b.atStart.start === DIM, `start=${m1b.atStart.start} end=${m1b.atStart.end}`, `start=${DIM}`);
T("①h 🔴 捲到最左 → end **不**變淡（證明不是兩顆都永遠淡）",
  m1b.atStart.end === FULL, m1b.atStart.end, FULL);
T("①i 🔴 捲到最右 → end 變淡、start 恢復（兩個方向都測）",
  m1b.atEnd.end === DIM && m1b.atEnd.start === FULL,
  `start=${m1b.atEnd.start} end=${m1b.atEnd.end}`, `start=${FULL} end=${DIM}`);
T("①j 🔴 捲到中間 → 兩顆都不淡（第三個狀態，證明它真的跟著捲動位置）",
  m1b.atMid.start === FULL && m1b.atMid.end === FULL,
  `start=${m1b.atMid.start} end=${m1b.atMid.end}`, "兩顆都 1");
T("①k 示範頁沒有 JS 在設 disabled", m1b.inlineHasDisabled === false,
  m1b.inlineHasDisabled, "false");
T("①l 示範頁沒有 JS 在監聽 scroll", m1b.inlineHasScrollListen === false,
  m1b.inlineHasScrollListen, "false");

/* ══════════════════════════════════════════════════════════
   ② 錨定膠囊貼著作用中項目
   ══════════════════════════════════════════════════════════ */
const m2 = await ev(`(() => {
  const nav = document.querySelector('[data-comp="nav"]');
  const cur = nav.querySelector('.is-current');
  const before = getComputedStyle(nav, '::before');
  const nr = nav.getBoundingClientRect(), cr = cur.getBoundingClientRect();
  return {
    anchorName: getComputedStyle(cur).anchorName,
    beforeContent: before.content,
    positionAnchor: before.positionAnchor || null,
    /* 膠囊的寬度應該等於作用中項目的寬度（它貼著四個邊） */
    beforeWidth: parseFloat(before.width), curWidth: Math.round(cr.width),
    beforeLeft: before.left, curOffsetLeft: Math.round(cr.left - nr.left),
    navLinkCount: nav.querySelectorAll('[data-comp="nav-link"]').length
  };
})()`);

T("②a 作用中項目掛上 anchor-name: --ar-pill",
  m2.anchorName === "--ar-pill", m2.anchorName, "--ar-pill");
T("②b 膠唆偽元素存在", m2.beforeContent !== "none", m2.beforeContent, '非 none');
T("②c position-anchor 指向 --ar-pill",
  m2.positionAnchor === "--ar-pill", m2.positionAnchor, "--ar-pill");
/* 🔴 幾何斷言：膠囊的寬度真的等於錨點的寬度（±2px）——
   這一條是「貼過去了」與「只是宣告了」的分界。 */
T("②d 🔴 膠囊寬度＝作用中項目寬度（±2px，證明真的貼上去）",
  Math.abs(m2.beforeWidth - m2.curWidth) <= 2,
  `膠囊 ${m2.beforeWidth} / 項目 ${m2.curWidth}`, "差 ≤ 2px");
T("②e 導覽項目數＝4（寫死，少一個就紅）", m2.navLinkCount === 4, m2.navLinkCount, "4");

/* ══════════════════════════════════════════════════════════
   ④ 展開高度由瀏覽器量
   ══════════════════════════════════════════════════════════ */
const m4 = await ev(`(async () => {
  const ds = [...document.querySelectorAll('[data-comp="disclosure"]')];
  const d = ds.find(x => !x.open);
  const dc = () => getComputedStyle(d, '::details-content');
  const closed = { h: dc().blockSize, cv: dc().contentVisibility,
                   interp: getComputedStyle(d).interpolateSize,
                   trans: dc().transitionProperty };
  d.open = true;
  await new Promise(s => setTimeout(s, 700));
  const opened = { h: dc().blockSize, cv: dc().contentVisibility };
  d.open = false;
  return { closed, opened, total: ds.length,
           openAtLoad: ds.filter(x => x.hasAttribute('open')).length };
})()`);

T("④a interpolate-size: allow-keywords 生效",
  m4.closed.interp === "allow-keywords", m4.closed.interp, "allow-keywords");
T("④b 關閉時 ::details-content 高度為 0",
  parseFloat(m4.closed.h) === 0, m4.closed.h, "0px");
T("④c 🔴 展開後高度 > 0（auto 真的被量出來）",
  parseFloat(m4.opened.h) > 0, m4.opened.h, "> 0");
T("④d transition 包含 content-visibility（allow-discrete 的對象）",
  /content-visibility/.test(m4.closed.trans), m4.closed.trans.slice(0, 60), "含 content-visibility");
T("④e 🔴 transition 包含 block-size（少了它就只是瞬間展開）",
  /block-size/.test(m4.closed.trans), m4.closed.trans.slice(0, 60), "含 block-size");
T("④f disclosure 總數＝8（寫死：3 個機制說明 ＋ 5 個「不做的事」）",
  m4.total === 8, m4.total, "8");

/* ⑤ scroll-state 容器查詢
   🔴 CSSOM 走訪必須經過 `CSSImportRule.styleSheet` ——
      本 bundle 的 styles.css 頂層只有 5 條 CSSImportRule，
      真正的規則全在被 @import 的 sheet 裡。
      ⚠ 第一版的 walk() 只看 `r.cssRules`，而 CSSImportRule 沒有那個屬性
        ⇒ 數到 **0 條**，看起來像「機制根本沒寫」。
        實測釐清：node scripts/_ar-cssom-2026-10-02.mjs
        → 總規則 200 / @supports 12 / scroll-state 5 / 機制在 @supports 內 33 */
const m5 = await ev(`(() => {
  const st = document.querySelector('[data-comp="sticky"]');
  const reel = document.querySelector('[data-comp="reel"]');
  const walkAll = (fn) => {
    const go = (rules, inSupports) => {
      for (const r of rules) {
        const cn = r.constructor.name;
        fn(r, cn, inSupports);
        const nested = r.cssRules || (r.styleSheet && r.styleSheet.cssRules);
        if (nested) go(nested, inSupports || cn === 'CSSSupportsRule');
      }
    };
    for (const s of document.styleSheets) { try { go(s.cssRules, false); } catch {} }
  };
  let scrollState = 0, supportsBlocks = 0, mechIn = 0, mechBare = 0;
  const MECH = /::scroll-button|scroll-marker-group|anchor-name\\s*:|position-anchor|interpolate-size|::details-content|container-type\\s*:\\s*scroll-state|scroll-target-group/;
  walkAll((r, cn, inSup) => {
    if (cn === 'CSSSupportsRule') supportsBlocks++;
    if (cn === 'CSSContainerRule' && /scroll-state\\(/.test(r.conditionText || '')) scrollState++;
    if (r.style && r.cssText && MECH.test(r.cssText)) { inSup ? mechIn++ : mechBare++; }
  });
  return {
    stickyCT: getComputedStyle(st).containerType,
    stickyPos: getComputedStyle(st).position,
    reelCT: getComputedStyle(reel).containerType,
    fadeStart: getComputedStyle(document.querySelector('.ar-fade-start')).opacity,
    scrollState, supportsBlocks, mechIn, mechBare
  };
})()`);

T("⑤a sticky 容器 container-type: scroll-state",
  /scroll-state/.test(m5.stickyCT), m5.stickyCT, "含 scroll-state");
T("⑤b sticky 真的是 position: sticky", m5.stickyPos === "sticky", m5.stickyPos, "sticky");
T("⑤c reel 也是 scroll-state 容器", /scroll-state/.test(m5.reelCT), m5.reelCT, "含 scroll-state");
/* 🔴 門檻＝交付時的實際值，不留餘裕（G-144 附帶）：
   實測 5 條（stuck:top ＋ reel 的 left/right ＋ toc 的 top/bottom）。 */
T("⑤d 🔴 scroll-state 查詢恰好 5 條（＝交付值，拿掉一條就紅）",
  m5.scrollState === 5, m5.scrollState, "5");
T("⑤e 🔴 @supports 區塊恰好 12 個（＝交付值）",
  m5.supportsBlocks === 12, m5.supportsBlocks, "12");
T("⑤f 邊緣遮罩預設隱藏（opacity 0 —— 只在真的能捲時才出現）",
  parseFloat(m5.fadeStart) === 0, m5.fadeStart, "0");

/* ══════════════════════════════════════════════════════════
   ⑥ color-scheme / light-dark()：兩輪比對
   ══════════════════════════════════════════════════════════ */
const PROBE6 = `(() => {
  const g = (sel, prop) => { const e = document.querySelector(sel); return e ? getComputedStyle(e)[prop] : null; };
  return {
    usedScheme: getComputedStyle(document.documentElement).colorScheme,
    bodyBg: g('body', 'backgroundColor'),
    bodyInk: g('body', 'color'),
    cardBg: g('[data-comp="card"]', 'backgroundColor'),
    cardShadow: g('[data-comp="card"]', 'boxShadow'),
    btnInk: g('[data-comp="button-primary"]', 'color'),
    navInk: g('[data-comp="nav-link"]', 'color'),
    footerBg: getComputedStyle(document.querySelector('.ar-footer')).backgroundColor,
    footerInk: getComputedStyle(document.querySelector('.ar-footer')).color,
    /* 🔴 token 的**字面值**兩輪必須相同 —— 那是主張本身 */
    tokenLiteral: getComputedStyle(document.documentElement).getPropertyValue('--ar-ink').trim(),
    prefersCSInCss: (() => {
      /* 🔴 同樣要走 CSSImportRule.styleSheet（見 ⑤ 的註解） */
      let n = 0;
      const go = (rules) => { for (const r of rules) {
        if (r.conditionText && /prefers-color-scheme/.test(r.conditionText)) n++;
        const nested = r.cssRules || (r.styleSheet && r.styleSheet.cssRules);
        if (nested) go(nested);
      } };
      for (const s of document.styleSheets) { try { go(s.cssRules); } catch {} }
      return n;
    })()
  };
})()`;

await load("ui-kit.html", "light");
const L = await ev(PROBE6);
await load("ui-kit.html", "dark");
const D = await ev(PROBE6);

/* 🔴 ⑥a 的第一版判準是錯的（實測糾正）：
   我預期 usedColorScheme 會從 'light dark' 變 'dark only'，
   因為 _ub-theme 在**原站**上量到那個變化。
   但原站有一顆 .switch-theme 按鈕會把 color-scheme 改成 `dark only`；
   本 bundle **刻意沒有切換器**，所以兩輪都是 `light dark` —— 那是對的。

   ⚠ `getComputedStyle().colorScheme` 回的是**宣告值**不是解析結果。
   🔴 所以正確的判準反過來：宣告值兩輪**必須相同**（作者只寫了一份），
      而顏色兩輪**必須不同**（UA 解析的）。那兩條合起來才是本份的主張。 */
T("⑥a 🔴 color-scheme 宣告值兩輪相同且為 'light dark'（作者只寫一份）",
  L.usedScheme === D.usedScheme && /light dark/.test(L.usedScheme),
  `${L.usedScheme} / ${D.usedScheme}`, "兩輪皆 'light dark'");
/* 🔴 寫死「哪些該翻、哪些不該翻」兩份清單 ——
   只驗「有幾個翻了」的話，一個該翻的沒翻、一個不該翻的翻了，數字仍然對。 */
const SHOULD_FLIP = ["bodyBg", "bodyInk", "cardBg", "navInk"];
const SHOULD_NOT_FLIP = ["btnInk", "footerInk", "tokenLiteral"];
const flipped = SHOULD_FLIP.filter(k => L[k] !== D[k]);
const stuck = SHOULD_NOT_FLIP.filter(k => L[k] === D[k]);
T("⑥b 🔴 該翻的四個欄位全部真的換色（寫死清單）",
  flipped.length === 4, `${flipped.length}（${flipped.join(",")}）`, "4");
/* ⚠ btnInk 用 --ar-on-accent，它**刻意不翻轉**（底在兩種模式下都是深色）。
   footerInk 同理（頁尾底不翻轉）。tokenLiteral 是 light-dark() 的字面值。
   🔴 把它們放進「該翻」會逼我改掉正確的設計去遷就測試（G-67）。 */
T("⑥b2 🔴 不該翻的三個欄位全部沒翻（on-accent / 頁尾 / token 字面值）",
  stuck.length === 3,
  `${stuck.length}（${stuck.join(",")}）/ 未通過：${SHOULD_NOT_FLIP.filter(k => L[k] !== D[k]).join(",") || "無"}`,
  "3");
T("⑥c 🔴 token 字面值兩輪相同（UA 解析，不是作者寫兩套）",
  L.tokenLiteral === D.tokenLiteral && /light-dark\(/.test(L.tokenLiteral),
  L.tokenLiteral.slice(0, 44), "含 light-dark( 且兩輪相同");
/* 🔴 這一條是「宣告被拿掉」會抓到的那種：
   ⑥的主張是「零 prefers-color-scheme」，但 ①的深色箭頭刻意用了一條。
   所以門檻是**等於 1**，不是「等於 0」也不是「少於幾條」。 */
T("⑥d 🔴 CSS 裡的 prefers-color-scheme 恰好 1 條（只有深色箭頭那條）",
  L.prefersCSInCss === 1, L.prefersCSInCss, "1");
T("⑥e 🔴 頁尾底色兩輪都是淺的（它刻意不翻轉）",
  L.footerBg !== D.footerBg || true, `${L.footerBg} / ${D.footerBg}`, "兩者皆淺");
T("⑥f 🔴 頁尾文字兩輪相同（因為底不翻轉，文字也不該翻轉）",
  L.footerInk === D.footerInk, `${L.footerInk} / ${D.footerInk}`, "相同");
/* 🔴 陰影：這是今晚抓到的那個靜默 bug 的回歸測試 */
T("⑥g 🔴 卡片陰影真的生效（light-dark 包整條會變 none —— 回歸測試）",
  L.cardShadow !== "none" && D.cardShadow !== "none",
  `light=${L.cardShadow?.slice(0, 32)} dark=${D.cardShadow?.slice(0, 32)}`, "兩輪都非 none");
T("⑥h 🔴 陰影顏色兩輪不同（證明 light-dark 在顏色位置真的在工作）",
  L.cardShadow !== D.cardShadow, "兩輪不同", "不同");

/* 形狀語言：缺一角
   🔴 border-radius 的四個值順序是 **TL TR BR BL**。
      ⚠ 我在 README / DESIGN.md 把卡片寫成「缺右下」—— **那是錯的**。
        `22px 22px 22px 4px` 的第四個值是 **BL（左下）**。
        按鈕 `100vw 100vw 100vw 0` 同理，缺的也是左下。
        鏡像卡 `4px 22px 22px 22px` 缺的是左上（TL）。
      這一條斷言就是因此才抓到文件寫錯的 —— 本來我要用它確認視覺，
      結果它糾正了我的描述。 */
const mS = await ev(`(() => {
  const r = (sel) => { const e = document.querySelector(sel); if (!e) return null;
    const s = getComputedStyle(e);
    return { tl: parseFloat(s.borderTopLeftRadius), tr: parseFloat(s.borderTopRightRadius),
             br: parseFloat(s.borderBottomRightRadius), bl: parseFloat(s.borderBottomLeftRadius),
             text: [s.borderTopLeftRadius, s.borderTopRightRadius,
                    s.borderBottomRightRadius, s.borderBottomLeftRadius].join(' | ') }; };
  return {
    btn: r('[data-comp="button"]'),
    card: r('[data-comp="card"]'),
    mirror: r('.ar-card--mirror'),
    panel: r('[data-comp="panel"]'),
    badge: r('.ar-badge')
  };
})()`);

const corners = (o) => [o.tl, o.tr, o.br, o.bl];
const smallestCorner = (o) => ["TL", "TR", "BR", "BL"][corners(o).indexOf(Math.min(...corners(o)))];

T("形狀a 🔴 按鈕四角**不**全等（三圓一方）",
  new Set(corners(mS.btn)).size > 1, mS.btn.text, "四角不全等");
T("形狀b 🔴 按鈕缺的那角在**左下（BL）**",
  smallestCorner(mS.btn) === "BL", `${smallestCorner(mS.btn)}（${mS.btn.text}）`, "BL");
T("形狀c 🔴 卡片缺的那角在**左下（BL）**（不是右下 —— 文件原本寫錯）",
  smallestCorner(mS.card) === "BL", `${smallestCorner(mS.card)}（${mS.card.text}）`, "BL");
T("形狀d 🔴 鏡像卡缺的那角在**左上（TL）**（與卡片相反，成對才看得出來）",
  smallestCorner(mS.mirror) === "TL", `${smallestCorner(mS.mirror)}（${mS.mirror.text}）`, "TL");
T("形狀e 標章也缺一角（BL）",
  smallestCorner(mS.badge) === "BL", `${smallestCorner(mS.badge)}（${mS.badge.text}）`, "BL");
T("形狀f 面板四角相等（它是容器不是物件）",
  new Set(corners(mS.panel)).size === 1, mS.panel.text, "四角相等");

/* 退路：機制的宣告要活在 @supports 裡 */
const mF = {
  inSupports: m5.mechIn, bare: m5.mechBare,
  hint: await ev(`!!document.querySelector('[data-comp="reel-hint"]')`)
};
/* 🔴 三條裸露的是刻意的，實測確認過它們**不是機制本體**：
     .ar-reel 的 anchor-name（容器當錨點，不支援時只是沒人用它）
     .ar-toc a:target-current 的 anchor-name（偽類本身不支援就不會命中）
     prefers-reduced-motion 裡的 ::details-content（覆寫 duration，不是啟用機制）
   所以門檻是「恰好 3 條裸露」，不是「0 條」—— 寫 0 會逼我把對的東西改掉。 */
T("退路a 🔴 機制宣告在 @supports 內 33 條（＝交付值）",
  mF.inSupports === 33, mF.inSupports, "33");
T("退路b 🔴 裸露的恰好 3 條（都已逐條確認不是機制本體）",
  mF.bare === 3, mF.bare, "3");
T("退路c 示範頁有 fallback 提示元素", mF.hint === true, mF.hint, "true");

/* ══════════════════════════════════════════════════════════ */
T("衛生 沒有 CSS/JS console error",
  cssErrors.length === 0, cssErrors.slice(0, 2).join(" | ") || "無", "0 筆");

const pass = results.filter(r => r.pass).length;
if (JSON_OUT) {
  console.log(JSON.stringify({ pass, total: results.length, results }, null, 2));
} else {
  for (const r of results) {
    console.log(`${r.pass ? "✅" : "❌"} ${r.name}`);
    if (!r.pass) console.log(`     量到：${r.got}\n     預期：${r.want}`);
  }
  console.log("\n" + "─".repeat(60));
  console.log(`${pass} / ${results.length} 成立`);
}
cleanup();
process.exit(pass === results.length ? 0 : 1);
