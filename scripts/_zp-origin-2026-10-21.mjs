#!/usr/bin/env node
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
/* 2026-10-21 原站實測：zachleat.com 的 :empty 在真實頁面上做了什麼（presence-driven 第 2 份）
 *
 * 🔴 為什麼要這支（G-7）：styles.css 只證明規則存在；而且原站用 CSS nesting（&:empty），
 *    候選器的正則拆不出父選擇器 ⇒ 必須在原站上量 computed 與盒子。
 *
 * 量三件事（presence-slot 沒有的三種處置）：
 *   ① dl.nextprev dd:empty —— 空格「換外觀」不是藏起來（停用樣式）
 *   ② table-of-contents:has(.top5:last-child, ol:empty) > * —— 父層看子層，目錄空就整塊收掉
 *   ③ .tags:empty —— 寬版不藏（::before 點線引導仍在、只拿掉 margin），窄版才 display:none
 *
 * 用法：node scripts/_zp-origin-2026-10-21.mjs
 * 輸出存 captures/zachleat-post/presence-origin.json
 */
import { writeFileSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-zporigin-${Date.now()}`;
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
async function viewport(w, h = 900) {
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await sleep(400);
}
async function go(url, ms = 5000) { await cdp.s("Page.navigate", { url }); await sleep(ms); }

const cdp = new CDP();
const out = {};
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();
  await viewport(1440);

  /* ═══ ① 文章頁 dl.nextprev：空的那格換外觀而不是藏起來 ═══ */
  await go("https://api.example.com/web/firefox-list-all-tabs/");
  const np = await cdp.evaluate(`(() => {
    const dds = [...document.querySelectorAll('dl.nextprev dd')];
    const m = el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      return { cls: el.className, empty: el.matches(':empty'), raw: JSON.stringify(el.innerHTML).slice(0,30),
        display: cs.display, bg: cs.backgroundColor, cursor: cs.cursor, radius: cs.borderTopLeftRadius,
        w: Math.round(r.width), h: Math.round(r.height) }; };
    const root = getComputedStyle(document.documentElement);
    return { dds: dds.map(m), bgAlt: root.getPropertyValue('--z-color-bg-alt').trim(),
      bodyBg: getComputedStyle(document.body).backgroundColor,
      scheme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' };
  })()`);
  out.nextprev = np;
  console.log("① dl.nextprev dd:empty");
  const e = np.dds.filter((x) => x.empty), f = np.dds.filter((x) => !x.empty);
  check("分母哨兵：2 個 dd、其中 1 個空（最新一篇沒有 Newer）", np.dds.length === 2 && e.length === 1, JSON.stringify(np.dds));
  check("空格：沒有藏起來（display≠none、盒子 >0）且換成停用外觀（bg-alt＋not-allowed＋圓角）",
    e.length === 1 && e[0].display !== "none" && e[0].w > 0 && e[0].h > 0 && e[0].bg !== "rgba(0, 0, 0, 0)" && e[0].cursor === "not-allowed" && e[0].radius !== "0px",
    `${JSON.stringify(e[0])} bgAlt=${np.bgAlt}`);
  check("🔴 負向：有內容的格不可是停用外觀", f.length === 1 && f[0].cursor !== "not-allowed" && f[0].bg === "rgba(0, 0, 0, 0)", JSON.stringify(f[0]));

  /* 空白字元坑：在空 dd 塞一個換行 */
  const ws = await cdp.evaluate(`(() => { const d = [...document.querySelectorAll('dl.nextprev dd')].find(x => x.matches(':empty'));
    d.textContent = '\\n  '; const cs = getComputedStyle(d); const r = { empty: d.matches(':empty'), bg: cs.backgroundColor, cursor: cs.cursor };
    d.textContent = ''; return r; })()`);
  out.nextprevWhitespace = ws;
  check("🔴 空白字元坑在原站也成立：塞換行後停用外觀消失", ws.empty === false && ws.cursor !== "not-allowed", JSON.stringify(ws));

  /* ═══ ② 目錄：:has(ol:empty) 父層看子層 ═══ */
  const tocOf = async () => cdp.evaluate(`(() => {
    const t = document.querySelector('.rail-toc table-of-contents'); if (!t) return { missing: true };
    const kids = [...t.children].map(k => ({ tag: k.tagName, cls: k.className, d: getComputedStyle(k).display, empty: k.matches(':empty'), n: k.children.length }));
    return { hasMatch: t.matches(':has(.top5:last-child, ol:empty)'), display: getComputedStyle(t).display,
      h: Math.round(t.getBoundingClientRect().height), kids,
      headings: document.querySelectorAll('main :is(h2, h3)').length, defined: !!customElements.get('table-of-contents') };
  })()`);
  const tocA = await tocOf();
  out.tocFewHeadings = tocA;
  console.log("\n② table-of-contents:has(.top5:last-child, ol:empty) > *");
  console.log(`       本篇：${JSON.stringify(tocA)}`);
  await go("https://api.example.com/web/table-of-contents/");
  const tocB = await tocOf();
  out.tocManyHeadings = tocB;
  console.log(`       多標題篇：${JSON.stringify(tocB)}`);
  check("分母哨兵：兩頁都找到 table-of-contents 元件", !tocA.missing && !tocB.missing);
  check("有標題的頁：:has 不成立、子元素可見、元件盒高 >0",
    !tocB.missing && tocB.headings > 1 && !tocB.hasMatch && tocB.kids.some((k) => k.d !== "none") && tocB.h > 0, `headings=${tocB.headings} h=${tocB.h}`);
  /* 合成空狀態：清空 ol（或移除 ol）量收合；不改原站結構以外的東西 */
  const tocC = await cdp.evaluate(`(() => { const t = document.querySelector('.rail-toc table-of-contents');
    const ol = t.querySelector('ol'); const saved = ol ? ol.innerHTML : null; if (ol) ol.innerHTML = '';
    const r = { hadOl: !!ol, hasMatch: t.matches(':has(.top5:last-child, ol:empty)'),
      kidsD: [...t.children].map(k => getComputedStyle(k).display), h: Math.round(t.getBoundingClientRect().height) };
    if (ol) ol.innerHTML = saved; return r; })()`);
  out.tocSyntheticEmpty = tocC;
  check("把同一頁的 ol 清空：:has 成立、全部子元素 display:none、元件盒高 0", tocC.hadOl && tocC.hasMatch && tocC.kidsD.every((d) => d === "none") && tocC.h === 0, JSON.stringify(tocC));
  await viewport(800);
  const tocD = await tocOf();
  out.tocNarrow = { hasMatch: tocD.hasMatch, display: tocD.display };
  console.log(`       （記錄不斷言）800px：${JSON.stringify(out.tocNarrow)}`);
  await viewport(1440);

  /* ═══ ③ /web/ 列表：.tags:empty 在寬版「不藏」，留下點線引導 ═══ */
  await go("https://api.example.com/web/", 7000);
  const ls = async () => cdp.evaluate(`(() => {
    const tags = [...document.querySelectorAll('.posts:not(.posts-withimg) li:not(.subhed) .tags')];
    const m = el => { const cs = getComputedStyle(el), b = getComputedStyle(el, '::before'); const r = el.getBoundingClientRect();
      return { empty: el.matches(':empty'), d: cs.display, w: Math.round(r.width), beforeMR: b.marginRight, beforeBB: b.borderBottomStyle, beforeContent: b.content }; };
    const all = tags.map(m), emp = all.filter(x => x.empty), full = all.filter(x => !x.empty);
    const wsOnly = tags.filter(s => !s.matches(':empty') && s.textContent.trim() === '' && !s.children.length).length;
    const g = [...document.querySelectorAll('.tags')].filter(x => x.matches(':empty') && !x.closest('.posts:not(.posts-withimg) li:not(.subhed)')).map(x => getComputedStyle(x).display);
    return { total: all.length, empty: emp.length, full: full.length, emptySample: emp[0], fullSample: full[0],
      emptyAllShown: emp.every(x => x.d !== 'none'), emptyAllDotted: emp.every(x => x.beforeBB === 'dotted'),
      emptyMR: [...new Set(emp.map(x => x.beforeMR))], fullMR: [...new Set(full.map(x => x.beforeMR))], wsOnly, otherEmptyDisplay: [...new Set(g)] };
  })()`);
  const L = await ls();
  out.archiveWide = L;
  console.log("\n③ /web/ .tags:empty（寬版 1440）");
  check("分母哨兵：讀到 >50 個 tags 槽、空與非空都有", L.total > 50 && L.empty > 10 && L.full > 10, `total=${L.total} empty=${L.empty} full=${L.full}`);
  check("寬版：空槽**不藏**（display≠none）且 ::before 畫點線引導", L.emptyAllShown && L.emptyAllDotted, JSON.stringify(L.emptySample));
  check("🔴 間距跟著內容：空槽 ::before margin-right 0，有標籤的 0.5em(≠0)",
    L.emptyMR.length === 1 && L.emptyMR[0] === "0px" && L.fullMR.every((x) => x !== "0px"), `empty=${L.emptyMR} full=${L.fullMR}`);
  check("原站沒有「只有空白字元」的槽", L.wsOnly === 0, `wsOnly=${L.wsOnly}`);
  await viewport(390, 844);
  const N = await ls();
  out.archiveNarrow = { emptyAllShown: N.emptyAllShown, sample: N.emptySample, total: N.total };
  check("🔴 負向：窄版（390）空槽回到 .tags:empty{display:none}", N.empty > 10 && !N.emptyAllShown && N.emptySample?.d === "none", JSON.stringify(N.emptySample));
  await viewport(1440);

  /* ═══ ⑤ 雙主題：probe-theme 報 changedVars=[]（KNOWN-ISSUES 2026-10-14 OPEN 再發：兩次量測共用 CSSOM）
     ⇒ 直接切 data-theme 兩輪量 computed，空格停用外觀兩個主題都要成立
     （原站 media 切換本身正常：<html> 無 data-theme、--z-color-bg #fff→#1d1d1d，2026-10-21 實測） ═══ */
  await go("https://api.example.com/web/firefox-list-all-tabs/", 4000);
  const themes = {};
  for (const th of ["light", "dark"]) {
    themes[th] = await cdp.evaluate(`(() => { document.documentElement.setAttribute('data-theme', '${th}');
      const r = getComputedStyle(document.documentElement); const vars = {};
      for (const v of ['--z-color-bg','--z-color-bg-alt','--z-color-border','--z-color-text','--z-color-text-heading','--z-color-text-secondary','--z-color-text-tertiary','--z-color-link','--z-color-primary','--z-color-badge-fire-bg','--z-color-badge-fire-text']) vars[v] = r.getPropertyValue(v).trim();
      const d = [...document.querySelectorAll('dl.nextprev dd')].find(x => x.matches(':empty'));
      const t = document.querySelector('.tags .tag'); const tc = t && getComputedStyle(t);
      return { vars, htmlBg: r.backgroundColor, scheme: r.colorScheme, emptyDd: d && { bg: getComputedStyle(d).backgroundColor, cursor: getComputedStyle(d).cursor },
        tag: tc && { color: tc.color, bg: tc.backgroundColor, border: tc.borderTopColor } }; })()`);
  }
  out.themes = themes;
  console.log("\n⑤ 雙主題 " + JSON.stringify(themes));
  const changed = Object.keys(themes.light.vars).filter((k) => themes.light.vars[k] !== themes.dark.vars[k]);
  check("🔴 切 data-theme 兩輪：--z-color-* 真的有變（≥5 個）", changed.length >= 5, `changed=${changed.length}/${Object.keys(themes.light.vars).length} ${changed.join(",")}`);
  check("兩個主題下空格都是 bg-alt＋not-allowed",
    ["light", "dark"].every((th) => themes[th].emptyDd?.cursor === "not-allowed" && themes[th].emptyDd.bg !== "rgba(0, 0, 0, 0)" && themes[th].emptyDd.bg !== themes[th].htmlBg),
    JSON.stringify({ l: themes.light.emptyDd, d: themes.dark.emptyDd }));

  /* ═══ ⓪ 擷取衛生（G-7 第 3 條：cron 沒有目視，改 DOM 探測）═══ */
  await go("https://api.example.com/web/firefox-list-all-tabs/", 4000);
  await cdp.evaluate(`(async () => { window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 1500)); window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 500)); })()`);
  const hy = await cdp.evaluate(`(() => { const vw = innerWidth * innerHeight;
    const ov = [...document.querySelectorAll('body *')].filter(e => { const cs = getComputedStyle(e); if (!['fixed','sticky'].includes(cs.position) && !(cs.position === 'absolute' && +cs.zIndex >= 1000)) return false;
      const r = e.getBoundingClientRect(); return r.width * r.height / vw > 0.25 && cs.visibility !== 'hidden' && cs.display !== 'none'; }).map(e => e.tagName + '.' + e.className);
    return { overlays: ov, dialogs: document.querySelectorAll('dialog[open]').length,
      popovers: (() => { try { return document.querySelectorAll(':popover-open').length; } catch { return -1; } })(),
      iframes: [...document.querySelectorAll('iframe')].filter(f => f.getBoundingClientRect().width > 0).map(f => f.src.slice(0, 60)),
      bodyOverflow: getComputedStyle(document.body).overflow }; })()`);
  out.hygiene = hy;
  console.log("\n⓪ 擷取衛生 " + JSON.stringify(hy));
  check("無大型遮罩／dialog／popover／可見 iframe、body 未鎖捲動",
    hy.overlays.length === 0 && hy.dialogs === 0 && hy.popovers <= 0 && hy.iframes.length === 0 && hy.bodyOverflow !== "hidden", JSON.stringify(hy));

  /* ═══ ④ token 實測 ═══ */
  await go("https://api.example.com/web/firefox-list-all-tabs/", 4000);
  out.tokens = await cdp.evaluate(`(() => {
    const g = (sel, props) => { const el = document.querySelector(sel); if (!el) return null;
      const cs = getComputedStyle(el); const o = { sel }; for (const p of props) o[p] = cs.getPropertyValue(p); return o; };
    const r = getComputedStyle(document.documentElement);
    const vars = {}; for (const v of ['--z-color-bg','--z-color-bg-alt','--z-color-border','--z-color-text','--z-color-text-heading','--z-color-text-secondary','--z-color-link','--z-color-primary','--z-border-radius-2','--shadow-color']) vars[v] = r.getPropertyValue(v).trim();
    return { vars, els: [ g('body', ['font-size','line-height','font-family','color','background-color']),
      g('h1', ['font-size','font-weight','line-height','font-family']), g('main h2', ['font-size','font-weight']),
      g('main a', ['color','text-decoration-line','text-underline-offset']),
      g('dl.nextprev', ['grid-template-columns','column-gap','row-gap']),
      g('.tags .tag', ['height','border-radius','padding-left','font-size','font-weight','color','border-top-color']) ] };
  })()`);
  console.log("\n④ tokens " + JSON.stringify(out.tokens));
} catch (err) {
  console.error("💥 " + (err.stack || err));
  results.push({ name: "腳本執行", ok: false, detail: String(err) });
} finally {
  cdp.close();
}
out.results = results;
out.measuredAt = new Date().toISOString();
writeFileSync(new URL("../captures/zachleat-post/presence-origin.json", import.meta.url), JSON.stringify(out, null, 2));
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} 成立 → captures/zachleat-post/presence-origin.json`);
process.exit(bad.length ? 1 : 0);
