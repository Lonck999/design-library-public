#!/usr/bin/env node
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
/* 2026-10-20 原站實測：sarasoueidan.com 的 :empty / :not(:empty) 真的在做事嗎？
 *
 * 🔴 為什麼要這支（G-7）：capture 的 styles.css 只證明「規則存在」。
 *    本維度的主張是「空的時候不佔位、有內容才長出外框」——
 *    那只能量 computed ＋ 實際盒子尺寸，而且要**在原站上**量，
 *    不是在我自己寫的 bundle 上量（那只能證明我寫得出來）。
 *
 * 量四件事：
 *   ① /speaking/ 的 .event__type span：空的 vs 有字的，display / padding / 盒高
 *   ② 🔴 「空白字元節點不算 :empty」—— 原站的空 span 是 `<span data-workshop></span>`
 *      還是帶縮排的？（後者會讓 :not(:empty) 成立 ⇒ 長出空 pill）
 *   ③ /newsletter/ 的 role=status / role=alert：注入前盒高、注入後 padding 與底色
 *   ④ p:empty 收合：在原站頁面插一個空 <p> 量它的盒高
 *
 * 用法：node scripts/_ps-origin-2026-10-20.mjs
 * 輸出存 captures/sara-speaking/presence-origin.json（G-64：量測結果要存檔）
 */
import { writeFileSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-psorigin-${Date.now()}`;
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

const cdp = new CDP();
const out = {};
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();

  /* ═══ ① ② speaking ═══ */
  await cdp.s("Page.navigate", { url: "https://api.example.com/speaking/" });
  await sleep(5000);
  const sp = await cdp.evaluate(`(() => {
    const spans = [...document.querySelectorAll('.event__type span')];
    const m = el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      return { empty: el.matches(':empty'), raw: JSON.stringify(el.innerHTML).slice(0,40),
               display: cs.display, pad: cs.paddingTop + ' ' + cs.paddingLeft,
               bg: cs.backgroundColor, w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10,
               radius: cs.borderTopLeftRadius, tt: cs.textTransform, fw: cs.fontWeight, fs: cs.fontSize }; };
    const all = spans.map(m);
    const emp = all.filter(x => x.empty), full = all.filter(x => !x.empty);
    const wsOnly = spans.filter(s => !s.matches(':empty') && s.textContent.trim() === '').map(m);
    return { total: all.length, empty: emp.length, full: full.length,
             emptySample: emp[0], fullSample: full[0], wsOnly,
             emptyAllZeroW: emp.every(x => x.w === 0), emptyAllNoBg: emp.every(x => x.bg === 'rgba(0, 0, 0, 0)'),
             fullAllPadded: full.every(x => x.pad !== '0px 0px'),
             bodyBg: getComputedStyle(document.body).backgroundColor,
             htmlBg: getComputedStyle(document.documentElement).backgroundColor,
             bodyColor: getComputedStyle(document.body).color };
  })()`);
  out.speaking = sp;
  console.log("① /speaking/ .event__type span");
  check("真的讀到 span（🔴 分母哨兵：讀到 0 個的話下面全部會空洞地通過）",
    sp.total > 20, `total=${sp.total} empty=${sp.empty} full=${sp.full}`);
  check("空的 span 寬度全部 0 且無底色（:not(:empty) 沒套上去）",
    sp.empty > 0 && sp.emptyAllZeroW && sp.emptyAllNoBg, JSON.stringify(sp.emptySample));
  check("有字的 span 全部有 padding（pill 長出來）",
    sp.full > 0 && sp.fullAllPadded, JSON.stringify(sp.fullSample));
  check("🔴 沒有「只有空白字元卻不算 :empty」的 span（否則會長出空 pill）",
    sp.wsOnly.length === 0, `wsOnly=${sp.wsOnly.length} ${JSON.stringify(sp.wsOnly[0] || "")}`);
  console.log(`       頁面底：body=${sp.bodyBg} html=${sp.htmlBg} ink=${sp.bodyColor}`);

  /* ═══ ⑤ token 實測（不是斷言，是給 bundle 抄值用的唯一來源）═══
     🔴 原站 CSS 引用了 --secondary-text-color / --dark-text-color /
        --body-background-color，但三者**從未定義**（grep live CSS 0 處）
        ⇒ 必須量 computed 才知道它們實際退回成什麼。 */
  out.tokens = await cdp.evaluate(`(() => {
    const g = (sel, props) => { const el = document.querySelector(sel); if (!el) return null;
      const cs = getComputedStyle(el); const o = { sel };
      for (const p of props) o[p] = cs.getPropertyValue(p); return o; };
    return [
      g('body', ['font-size','line-height','font-family','color']),
      g('h1', ['font-size','font-weight','line-height']),
      g('h2', ['font-size','font-weight','line-height']),
      g('.event', ['background-color','padding-top','border-top-left-radius','font-size']),
      g('.event__name', ['font-size','font-weight','margin-block-end']),
      g('.event__location', ['color','gap','margin-block-end']),
      g('.event__type.event__type', ['margin-block-end']),
      g('main a, .slice a', ['color','text-decoration-line','text-decoration-thickness','text-underline-offset']),
      g('.site-header', ['border-bottom-color','border-bottom-width','padding-top']),
      g('.site-nav a, nav a', ['color','font-size','font-weight']),
      g('#skip-link', ['background-color','color']),
    ];
  })()`);
  for (const t of out.tokens) console.log("   ⑤ " + JSON.stringify(t));

  /* ═══ ③ ④ newsletter ═══ */
  await cdp.s("Page.navigate", { url: "https://api.example.com/newsletter/" });
  await sleep(5000);
  const nl = await cdp.evaluate(`(async () => {
    const q = s => document.querySelector(s);
    const m = el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      return { empty: el.matches(':empty'), h: Math.round(r.height*10)/10, pad: cs.paddingTop,
               bg: cs.backgroundColor, color: cs.color, radius: cs.borderTopLeftRadius,
               before: getComputedStyle(el, '::before').content.slice(0, 60) }; };
    const st = q('[role=status]'), al = q('[role=alert]');
    if (!st || !al) return { missing: true };
    const r = { statusBefore: m(st), alertBefore: m(al) };
    st.textContent = 'Thanks! Please check your inbox.';
    al.textContent = 'Something went wrong.';
    await new Promise(x => setTimeout(x, 100));
    r.statusAfter = m(st); r.alertAfter = m(al);
    st.textContent = ''; al.textContent = '';
    await new Promise(x => setTimeout(x, 100));
    r.statusCleared = m(st);
    /* 🔴 空白字元：塞一個換行，看它算不算 :empty */
    st.textContent = '\\n  ';
    await new Promise(x => setTimeout(x, 100));
    r.statusWhitespace = m(st);
    st.textContent = '';
    /* ④ p:empty */
    const p = document.createElement('p'); (q('main') || document.body).appendChild(p);
    const cs = getComputedStyle(p);
    r.emptyP = { display: cs.display, h: p.getBoundingClientRect().height, margin: cs.marginBlockStart };
    const p2 = document.createElement('p'); p2.textContent = 'x'; (q('main') || document.body).appendChild(p2);
    r.fullP = { display: getComputedStyle(p2).display, margin: getComputedStyle(p2).marginBlockStart };
    return r;
  })()`);
  out.newsletter = nl;
  console.log("\n③ /newsletter/ live region");
  check("找到原站預放的 role=status 與 role=alert", !nl.missing);
  if (!nl.missing) {
    check("注入前：兩個 region 盒高 0（平時零佔位）",
      nl.statusBefore.h === 0 && nl.alertBefore.h === 0,
      `status h=${nl.statusBefore.h} alert h=${nl.alertBefore.h}`);
    check("注入後：兩個都長出 padding 16px ＋ 底色 ＋ 圓角",
      nl.statusAfter.pad === "16px" && nl.alertAfter.pad === "16px" &&
      nl.statusAfter.bg !== "rgba(0, 0, 0, 0)" && nl.alertAfter.bg !== "rgba(0, 0, 0, 0)",
      `status ${JSON.stringify(nl.statusAfter)}\n       alert  ${JSON.stringify(nl.alertAfter)}`);
    check("🔴 負向：清空後回到 0 高（不是注入一次就永久長出外框）",
      nl.statusCleared.h === 0, `h=${nl.statusCleared.h}`);
    check("alert 才有圖示、status 沒有（::before content 不同）",
      nl.alertAfter.before.startsWith("url(") && (nl.statusAfter.before === "none" || nl.statusAfter.before === '""' || nl.statusAfter.before === "normal"),
      `alert ::before=${nl.alertAfter.before}  status ::before=${nl.statusAfter.before}`);
    console.log(`       🔍 空白字元注入後：empty=${nl.statusWhitespace.empty} h=${nl.statusWhitespace.h} pad=${nl.statusWhitespace.pad}`);
    console.log("\n④ p:empty");
    check("空 <p> 是 display:none、有字的 <p> 不是",
      nl.emptyP.display === "none" && nl.fullP.display !== "none",
      `empty=${JSON.stringify(nl.emptyP)} full=${JSON.stringify(nl.fullP)}`);
  }
} catch (e) {
  console.error("💥 " + (e.stack || e));
  results.push({ name: "腳本執行", ok: false, detail: String(e) });
} finally {
  cdp.close();
}
out.results = results;
out.measuredAt = new Date().toISOString();
writeFileSync(new URL("../captures/sara-speaking/presence-origin.json", import.meta.url), JSON.stringify(out, null, 2));
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} 成立 → captures/sara-speaking/presence-origin.json`);
process.exit(bad.length ? 1 : 0);
