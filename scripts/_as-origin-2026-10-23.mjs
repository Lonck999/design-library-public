#!/usr/bin/env node
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
/* CDP 外殼沿用 _lm-origin-2026-10-22.mjs（含 exit handler，見 scripts/LESSONS §十三）；說明見下方檔頭 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-asorigin-${Date.now()}`;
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

/* ══════════════════════════════════════════════════════════════════════
 * 2026-10-23 原站實測：astro.build 的三個替身各用不同策略，各自真的有效嗎？
 * （metric-matched-fallback 第 2 份 body-double）
 *
 * 🔴 為什麼要這支（G-7／G-121）：styles.css 只證明 @font-face 寫了描述子。
 *    「寫了」≠「有效」，而且本站三個替身寫法不同：
 *      inter-fallback     → local(Arial)        四個描述子全寫
 *      obviously-fallback → local(Verdana)      只有 size-adjust 112% ＋ line-gap 19%
 *      md-io-fallback     → local(Courier New)  只有 line-gap 7%（沒有 size-adjust）
 *    「少寫」是刻意的（字型本身已經對得上）還是偷懶（沒對上），只有量才知道。
 *
 * 量法同 _lm-origin：同一串英文、同字級、同寬（300px），排三次：
 *   real（正式字型、確認 loaded）／fb（原站替身）／raw（同一支系統字、不加描述子）
 * 量：單行寬、line-height:normal 行盒高、300px 寬段高（normal 行高與原站實際行高兩種）。
 *
 * 用法：node scripts/_as-origin-2026-10-23.mjs   輸出 captures/astro/fallback-origin.json
 * ══════════════════════════════════════════════════════════════════════ */

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}
const note = (s) => console.log(`       ⚠ 觀察（不斷言）：${s}`);

/* 字級／行高取原站實際類別：.body 16px/1.5rem wght 300、.heading-2 36px/1.25、.code 14px */
const PAIRS = [
  { real: "Inter",     fb: "inter-fallback",     raw: "Arial",       weight: 300, size: 16, lh: "24px" },
  { real: "Obviously", fb: "obviously-fallback", raw: "Verdana",     weight: 400, size: 36, lh: "1.25" },
  { real: "MDIO",      fb: "md-io-fallback",     raw: "Courier New", weight: 400, size: 14, lh: "normal" },
];
const TEXT = "Astro is the web framework for building content-driven websites like blogs, marketing, and e-commerce";

const cdp = new CDP();
const out = { url: "https://api.example.com/", pairs: [], shift: {} };
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: out.url });
  await sleep(7000);

  /* ═══ 0. 前提 ═══ */
  const pre = await cdp.evaluate(`(async () => {
    await document.fonts.ready;
    const faces = [...document.fonts].map(f => ({ family: f.family.replace(/^"|"$/g,''), weight: f.weight, status: f.status,
      ascent: f.ascentOverride, descent: f.descentOverride, lineGap: f.lineGapOverride, size: f.sizeAdjust }));
    const fb = faces.filter(f => /-fallback$/.test(f.family));
    const fbFam = [...new Set(fb.map(f => f.family))];
    const sample = ['h1','h2','.heading-2','.body','p','code','.font-mono','button'].map(s => {
      const el = document.querySelector(s); return el ? { s, ff: getComputedStyle(el).fontFamily, lh: getComputedStyle(el).lineHeight } : { s, ff: null }; });
    /* 全頁可見元素：line-height 是 normal 的有多少、各用哪個堆疊（判斷 line-gap-override 有沒有舞台）*/
    const all = [...document.querySelectorAll('body *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().height > 0);
    const lhNormal = {};
    const byFirst = {};
    for (const e of all) { const cs = getComputedStyle(e); const k = cs.fontFamily.split(',')[0].trim();
      byFirst[k] = (byFirst[k] || 0) + 1; if (cs.lineHeight === 'normal') lhNormal[k] = (lhNormal[k] || 0) + 1; }
    return { faceTotal: faces.length, fb, fbFam, sample, title: document.title, textEls: all.length, byFirst, lhNormal };
  })()`);
  out.pre = pre;
  console.log("0. 前提");
  check("分母哨兵：頁面是 Astro 本體", /Astro/.test(pre.title), pre.title);
  check("document.fonts 裡有 3 個相異替身 family", pre.fbFam.length === 3, JSON.stringify(pre.fb));
  const stackOk = pre.sample.filter(x => x.ff && /-fallback/.test(x.ff.split(",")[1] || ""));
  check("真實元素的 computed font-family 第二順位就是替身（≥ 3 個取樣）", stackOk.length >= 3,
    stackOk.map(x => `${x.s}: ${x.ff.slice(0, 50)} lh=${x.lh}`).join(" ｜ "));
  console.log(`       全頁文字元素 ${pre.textEls}，第一順位分布 ${JSON.stringify(pre.byFirst)}`);
  console.log(`       其中 line-height: normal ${JSON.stringify(pre.lhNormal)}`);

  /* ═══ 1. 三種排法逐對量 ═══ */
  console.log("\n1. real / fb / raw 三種排法");
  for (const p of PAIRS) {
    const r = await cdp.evaluate(`(async () => {
      const P = ${JSON.stringify(p)}, T = ${JSON.stringify(TEXT)};
      await document.fonts.load(P.weight + ' ' + P.size + 'px "' + P.real + '"');
      const realFace = [...document.fonts].find(f => f.family.replace(/^"|"$/g,'') === P.real);
      const host = document.createElement('div');
      host.style.cssText = 'position:absolute;left:-9999px;top:0;';
      document.body.appendChild(host);
      const m = fam => {
        const base = 'font-weight:' + P.weight + ';font-size:' + P.size + 'px;font-family:"' + fam + '";font-synthesis:none;font-variation-settings:normal;font-feature-settings:normal;letter-spacing:normal;';
        const one = document.createElement('span');
        one.style.cssText = base + 'white-space:nowrap;line-height:normal;display:inline-block;';
        one.textContent = T;
        const pN = document.createElement('div'); pN.style.cssText = base + 'width:300px;line-height:normal;'; pN.textContent = T + ' ' + T;
        const pS = document.createElement('div'); pS.style.cssText = base + 'width:300px;line-height:' + P.lh + ';'; pS.textContent = T + ' ' + T;
        host.append(one, pN, pS);
        const a = one.getBoundingClientRect();
        return { w: +a.width.toFixed(2), lineH: +a.height.toFixed(2), paraNormal: +pN.getBoundingClientRect().height.toFixed(2), paraSite: +pS.getBoundingClientRect().height.toFixed(2) };
      };
      const res = { real: m(P.real), fb: m(P.fb), raw: m(P.raw), realStatus: realFace ? realFace.status : 'missing' };
      host.remove();
      return res;
    })()`);
    const d = (k, x) => +Math.abs(r[x][k] - r.real[k]).toFixed(2);
    const row = { ...p, ...r, delta: {} };
    for (const k of ["w", "lineH", "paraNormal", "paraSite"]) row.delta[k] = { fb: d(k, "fb"), raw: d(k, "raw") };
    out.pairs.push(row);
    console.log(`  ── ${p.real} ${p.weight} ${p.size}px（real face: ${r.realStatus}）`);
    for (const k of ["w", "lineH", "paraNormal", "paraSite"])
      console.log(`       ${k.padEnd(10)} real ${r.real[k]} ｜ fb ${r.fb[k]}（差 ${row.delta[k].fb}）｜ raw ${r.raw[k]}（差 ${row.delta[k].raw}）`);
    check(`[${p.real}] 分母哨兵：正式字型 loaded`, r.realStatus === "loaded", r.realStatus);
    out.pairs.at(-1).verdict = {
      widthCloser: row.delta.w.fb < row.delta.w.raw,
      lineHCloser: row.delta.lineH.fb < row.delta.lineH.raw,
      paraSiteCloser: row.delta.paraSite.fb <= row.delta.paraSite.raw,
    };
    note(`寬 替身${row.delta.w.fb < row.delta.w.raw ? "較近" : "🔴 較遠或相同"}／normal 行盒 替身${row.delta.lineH.fb < row.delta.lineH.raw ? "較近" : "🔴 較遠或相同"}／原站行高下段高 替身${row.delta.paraSite.fb <= row.delta.paraSite.raw ? "不遜於裸字" : "🔴 較遠"}`);
  }

  /* ═══ 2. 首頁真實版面：三個寬度、各堆疊分開算 ═══ */
  console.log("\n2. 首頁真實版面：正式字型還沒到時（每個堆疊分開算，三個寬度）");
  for (const vw of [390, 768, 1440]) {
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: vw, height: 900, deviceScaleFactor: 1, mobile: vw < 500 });
    await sleep(1200);
    const s = await cdp.evaluate(`(async () => {
      const groups = {};
      /* 🔴 第一版沒濾 display:inline —— inline 元素的 getBoundingClientRect().height 是「內容區」（ascent+descent），
         不是行盒；行高固定時它變高**不會推動任何版面**。第一版 Obviously 群組「只剩替身跳 +30」全部來自 8 個 inline <strong>
         （每個 +5），區塊元素一個都沒動 ⇒ 量到的是字型度量本身，不是版面跳動（見 README「量測器的錯」）。
         改法：只算 display 不是 inline 的元素，另外量整頁 scrollHeight。 */
      const els = [...document.querySelectorAll('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'inline');
      for (const e of els) { const ff = getComputedStyle(e).fontFamily; const parts = ff.split(',').map(x => x.trim());
        if (!/-fallback/.test(parts[1] || '')) continue; (groups[parts[0]] ||= []).push([e, ff]); }
      const res = {};
      for (const [k, list] of Object.entries(groups)) {
        const H = () => +list.reduce((s, [e]) => s + e.getBoundingClientRect().height, 0).toFixed(2);
        const set = n => list.forEach(([e, ff]) => { e.style.fontFamily = ff.split(',').map(x => x.trim()).slice(n).join(', '); });
        const a = H(); set(1); const b = H(); set(2); const c = H();
        list.forEach(([e]) => e.style.removeProperty('font-family')); const d = H();
        res[k] = { n: list.length, realH: a, fbH: b, rawH: c, restoredH: d };
      }
      /* 整頁高：所有含替身堆疊的元素一起換 */
      const all = Object.values(groups).flat();
      const docH = () => document.documentElement.scrollHeight;
      const d0 = docH();
      all.forEach(([e, ff]) => { e.style.fontFamily = ff.split(',').map(x => x.trim()).slice(1).join(', '); }); const d1 = docH();
      all.forEach(([e, ff]) => { e.style.fontFamily = ff.split(',').map(x => x.trim()).slice(2).join(', '); }); const d2 = docH();
      all.forEach(([e]) => e.style.removeProperty('font-family')); const d3 = docH();
      res.__doc = { n: all.length, realH: d0, fbH: d1, rawH: d2, restoredH: d3 };
      return res;
    })()`);
    out.shift[vw] = s;
    for (const [k, v] of Object.entries(s))
      console.log(`       ${vw}px ${k.padEnd(10)} n=${String(v.n).padStart(3)}  real ${v.realH} ｜ 只剩替身 ${v.fbH}（跳 ${(v.fbH - v.realH).toFixed(1)}）｜ 沒替身 ${v.rawH}（跳 ${(v.rawH - v.realH).toFixed(1)}）｜ 還原 ${v.restoredH}`);
    check(`[${vw}px] 還原後回到原高度（量測沒有副作用）`, Object.values(s).every(v => Math.abs(v.restoredH - v.realH) < 1));
  }
  const sum = (k) => Object.values(out.shift).reduce((t, s) => t + Object.entries(s).filter(([g]) => g !== "__doc").reduce((u, [, v]) => u + Math.abs(v[k] - v.realH), 0), 0);
  const docSum = (k) => Object.values(out.shift).reduce((t, s) => t + Math.abs(s.__doc[k] - s.__doc.realH), 0);
  out.docTotals = { jFb: docSum("fbH"), jRaw: docSum("rawH") };
  console.log(`       整頁 scrollHeight 三寬加總：只剩替身跳 ${out.docTotals.jFb}px ｜ 沒替身跳 ${out.docTotals.jRaw}px`);
  check("🔴 負向：整頁高——沒有替身時真的會跳（≥ 2px）", out.docTotals.jRaw >= 2, `${out.docTotals.jRaw}px`);
  check("整頁高：只剩替身時跳 ≤ 2px（佔一樣的空間，不只是「比沒有好」）", out.docTotals.jFb <= 2, `${out.docTotals.jFb}px`);
  const jFb = sum("fbH"), jRaw = sum("rawH");
  out.totals = { jFb, jRaw };
  console.log(`\n       三寬全堆疊加總：只剩替身跳 ${jFb.toFixed(1)}px ｜ 沒替身跳 ${jRaw.toFixed(1)}px`);
  check("🔴 負向：沒有替身時版面真的會跳（≥ 2px）", jRaw >= 2, `${jRaw.toFixed(1)}px`);
  check("有替身時跳得比沒有替身少", jFb < jRaw, `${jFb.toFixed(1)} < ${jRaw.toFixed(1)}`);
  check("區塊元素：只剩替身時跳 ≤ 2px", jFb <= 2, `${jFb.toFixed(1)}px`);
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
out.results = results;
out.measuredAt = new Date().toISOString();
writeFileSync(new URL("../captures/astro/fallback-origin.json", import.meta.url), JSON.stringify(out, null, 2));
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
import { writeFileSync } from "node:fs";
