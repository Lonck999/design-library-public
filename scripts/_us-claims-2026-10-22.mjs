#!/usr/bin/env node
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
/* CDP 外殼沿用 _zp-origin-2026-10-21.mjs（含 exit handler，見 scripts/LESSONS §十三）；說明見下方檔頭 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-usclaims-${Date.now()}`;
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
 * 2026-10-22 understudy bundle 主張驗證（開真瀏覽器量 bundle 自己的例頁）
 *
 * 主張：
 *   ① 替身 face 真的存在、真的帶 override（document.fonts，FontFace 屬性）
 *   ② 每個字重：替身與正式字型的「段高」差 < 沒有替身的段高差（四組）
 *   ③ 每個字重：line-height:normal 的行盒高，替身與正式字型差 ≤ 1px
 *   ④ 例頁 home.html：把正式字型從堆疊拿掉 ⇒ 有替身跳得比沒替身少，且沒替身真的會跳
 *   ⑤ auditStacks()：例頁所有文字元素的堆疊都是「正式 → 替身」（0 筆違規）
 *      🔴 負向：植入一個只寫 "Understudy Serif", Georgia 的元素 ⇒ 必須抓到 1 筆
 *   ⑥ 雙主題：data-color-mode=dark 時 --us-bg / --us-ink 真的換
 *   ⑦ 紅線：bundle.js 沒有 fonts.ready.then 型寫法；🔴 負向：植入那行必須 throw
 *
 * 用法：node scripts/_us-claims-2026-10-22.mjs
 * ══════════════════════════════════════════════════════════════════════ */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const B = join(ROOT, "bundles/understudy");

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}

const PAIRS = [
  { real: "Understudy Serif", fb: "Understudy Serif Fallback", raw: "Georgia", weight: 400, size: 18 },
  { real: "Understudy Serif", fb: "Understudy Serif Fallback", raw: "Georgia", weight: 600, size: 26 },
  { real: "Understudy Sans",  fb: "Understudy Sans Fallback",  raw: "Arial",   weight: 400, size: 15 },
  { real: "Understudy Sans",  fb: "Understudy Sans Fallback",  raw: "Arial",   weight: 600, size: 16 },
];
const TEXT = "Le gouvernement présente un budget sous tension, l’Assemblée nationale s’apprête à un débat difficile";

const cdp = new CDP();
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: "file://" + join(B, "examples/home.html") });
  await sleep(2500);
  await cdp.evaluate("document.fonts.ready.then(() => 1)");

  console.log("① 替身 face");
  const faces = await cdp.evaluate(`[...document.fonts].map(f => ({ family: f.family.replace(/^"|"$/g,''), weight: f.weight, status: f.status,
    size: f.sizeAdjust, ascent: f.ascentOverride, descent: f.descentOverride, gap: f.lineGapOverride }))`);
  const fbs = faces.filter((f) => / Fallback$/.test(f.family));
  check("分母哨兵：4 個替身 face（Serif 400/600、Sans 400/600）", fbs.length === 4, JSON.stringify(fbs.map((f) => f.family + " " + f.weight)));
  check("每個替身都帶非預設 override（size≠100%、ascent/descent≠normal）",
    fbs.length === 4 && fbs.every((f) => f.size !== "100%" && f.ascent !== "normal" && f.descent !== "normal"),
    JSON.stringify(fbs.map((f) => [f.size, f.ascent, f.descent, f.gap])));
  check("🔴 每個字重一組獨立數字（Serif 400 與 600 的 size-adjust 不同）",
    new Set(fbs.filter((f) => /Serif/.test(f.family)).map((f) => f.size)).size === 2);

  console.log("\n②③ 三種排法逐對量");
  for (const p of PAIRS) {
    const r = await cdp.evaluate(`(async () => {
      const P = ${JSON.stringify(p)}, T = ${JSON.stringify(TEXT)};
      await document.fonts.load(P.weight + ' ' + P.size + 'px "' + P.real + '"');
      const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;';
      document.body.appendChild(host);
      const m = fam => {
        const one = document.createElement('span');
        one.style.cssText = 'white-space:nowrap;line-height:normal;display:inline-block;font:' + P.weight + ' ' + P.size + 'px "' + fam + '";font-synthesis:none;';
        one.textContent = T;
        const para = document.createElement('div');
        para.style.cssText = 'width:300px;line-height:normal;font:' + P.weight + ' ' + P.size + 'px "' + fam + '";font-synthesis:none;';
        para.textContent = T + ' ' + T;
        host.append(one, para);
        const a = one.getBoundingClientRect(), b = para.getBoundingClientRect();
        return { w: +a.width.toFixed(2), lineH: +a.height.toFixed(2), paraH: +b.height.toFixed(2) };
      };
      const realLoaded = [...document.fonts].some(f => f.family.replace(/^"|"$/g,'') === P.real && f.status === 'loaded');
      const res = { real: m(P.real), fb: m(P.fb), raw: m(P.raw), realLoaded };
      host.remove(); return res;
    })()`);
    const d = (k, x) => +Math.abs(r[x][k] - r.real[k]).toFixed(2);
    const D = { wFb: d("w", "fb"), wRaw: d("w", "raw"), hFb: d("lineH", "fb"), hRaw: d("lineH", "raw"), pFb: d("paraH", "fb"), pRaw: d("paraH", "raw") };
    console.log(`  ── ${p.real} ${p.weight} ${p.size}px`);
    console.log(`       寬 real ${r.real.w} fb ${r.fb.w}(${D.wFb}) raw ${r.raw.w}(${D.wRaw}) ｜ 行高 ${r.real.lineH}/${r.fb.lineH}/${r.raw.lineH} ｜ 段高 ${r.real.paraH}/${r.fb.paraH}/${r.raw.paraH}`);
    check(`[${p.real} ${p.weight}] 分母哨兵：正式字型 loaded`, r.realLoaded);
    check(`[${p.real} ${p.weight}] 🔴 負向：沒有替身時段高或行高真的不同`, D.pRaw > 0 || D.hRaw >= 1, `段高差 ${D.pRaw}、行高差 ${D.hRaw}`);
    check(`[${p.real} ${p.weight}] ② 段高：替身比沒替身更接近`, D.pFb < D.pRaw || (D.pRaw === 0 && D.pFb === 0), `fb ${D.pFb} vs raw ${D.pRaw}`);
    /* ②b 🔴 負向控制③逼出來的：把 Serif 600 換成 400 那組數字，段高差 58px —— 仍「比沒替身（99）近」，
       ②照樣綠。「比沒有好」不是本份的主張；主張是「佔一樣的空間」⇒ 段高差不得超過一行。 */
    check(`[${p.real} ${p.weight}] ②b 段高差 ≤ 一行（${r.real.lineH}px）`, D.pFb <= r.real.lineH, `fb 差 ${D.pFb}`);
    check(`[${p.real} ${p.weight}] ③ 行盒高差 ≤ 1px`, D.hFb <= 1, `fb ${D.hFb}（raw ${D.hRaw}）`);
  }

  console.log("\n④ 例頁：把正式字型從堆疊拿掉（390／768／1280 三個寬度加總）");
  /* 🔴 第一版只量 1280 寬：三個值全是 427 —— 不是替身沒作用，是那個寬度下例頁沒有任何一行
     剛好卡在折行邊界（行高固定，所以只有「折行數」會改變元素高度）。
     那是例頁文字太短的量測盲點，不是機制的問題；改成三個寬度加總。 */
  const shift = { n: 0, a: 0, b: 0, c: 0, d: 0, per: {} };
  for (const w of [390, 768, 1280]) {
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
    await sleep(400);
    const s = await cdp.evaluate(`(() => {
      const els = [...document.querySelectorAll('.us-title, .us-chapo, .us-card__title, .us-card__desc, .us-live-feed li')]
        .filter(e => e.getBoundingClientRect().height > 0);
      const orig = els.map(e => getComputedStyle(e).fontFamily);
      const split = s => s.split(',').map(x => x.trim());
      const H = () => +els.reduce((s, e) => s + e.getBoundingClientRect().height, 0).toFixed(2);
      const set = n => els.forEach((e, i) => { e.style.fontFamily = split(orig[i]).slice(n).join(', '); });
      const a = H(); set(1); const b = H(); const sb = getComputedStyle(els[0]).fontFamily;
      set(2); const c = H(); const sc = getComputedStyle(els[0]).fontFamily;
      els.forEach(e => e.style.removeProperty('font-family')); const d = H();
      return { n: els.length, a, b, c, d, sb: sb.slice(0, 50), sc: sc.slice(0, 50) };
    })()`);
    shift.per[w] = s; shift.n += s.n; shift.a += s.a; shift.b += s.b; shift.c += s.c; shift.d += s.d; shift.sb = s.sb; shift.sc = s.sc;
    console.log(`       ${w}px：${s.n} 個元素 real ${s.a} ｜ 只剩替身 ${s.b} ｜ 沒替身 ${s.c}`);
  }
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  console.log(`       加總：real ${shift.a} ｜ 只剩替身 ${shift.b} ｜ 沒替身 ${shift.c} ｜ 還原 ${shift.d}`);
  check("分母哨兵：≥ 8 個元素，改寫後第一順位真的是替身／系統字",
    shift.n >= 8 && /Fallback/.test(shift.sb.split(",")[0]) && !/Fallback|Understudy/.test(shift.sc.split(",")[0]), `${shift.sb} ｜ ${shift.sc}`);
  check("還原無副作用", Math.abs(shift.d - shift.a) < 1);
  check("🔴 負向：沒有替身時例頁真的會跳", Math.abs(shift.c - shift.a) >= 2, `跳 ${Math.abs(shift.c - shift.a)}px`);
  check("有替身跳得比沒替身少", Math.abs(shift.b - shift.a) < Math.abs(shift.c - shift.a),
    `替身 ${Math.abs(shift.b - shift.a)}px < 沒替身 ${Math.abs(shift.c - shift.a)}px`);

  console.log("\n⑤ auditStacks()");
  const au = await cdp.evaluate(`(() => {
    const before = Understudy.auditStacks().length;
    const el = document.createElement('p'); el.textContent = 'planted'; el.style.fontFamily = '"Understudy Serif", Georgia, serif';
    document.body.appendChild(el);
    const planted = Understudy.auditStacks().length;
    el.remove();
    const after = Understudy.auditStacks().length;
    const total = [...document.querySelectorAll('body *')].filter(e => e.textContent.trim()).length;
    return { before, planted, after, total };
  })()`);
  check("分母哨兵：掃描範圍 > 20 個文字元素", au.total > 20, `total=${au.total}`);
  check("例頁 0 筆違規", au.before === 0, `before=${au.before}`);
  check("🔴 負向：植入「正式字型後面直接接 Georgia」⇒ 抓到 ≥1 筆；移除後回到 0", au.planted >= 1 && au.after === 0, JSON.stringify(au));

  console.log("\n⑥ 雙主題");
  const th = await cdp.evaluate(`(() => {
    const g = () => { const cs = getComputedStyle(document.documentElement); return [cs.getPropertyValue('--us-bg').trim(), cs.getPropertyValue('--us-ink').trim(), getComputedStyle(document.body).backgroundColor]; };
    const l = g(); document.documentElement.dataset.colorMode = 'dark'; const d = g(); delete document.documentElement.dataset.colorMode;
    return { l, d };
  })()`);
  check("data-color-mode=dark ⇒ --us-bg、--us-ink、body 底色都換", th.l.every((v, i) => v && v !== th.d[i]), JSON.stringify(th));

  console.log("\n⑦ 紅線：不准用 JS 等字型");
  const src = readFileSync(join(B, "components/components.bundle.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const red = await cdp.evaluate(`(() => {
    const r = {};
    try { Understudy.assertNoFontLoadingHacks(${JSON.stringify(src)}); r.clean = true; } catch (e) { r.clean = false; r.e = e.message; }
    try { Understudy.assertNoFontLoadingHacks('document.fonts.ready.then(() => document.documentElement.classList.add("fonts-loaded"))'); r.planted = false; } catch (e) { r.planted = true; }
    return r;
  })()`);
  check("bundle.js 本身通過（註解已剝）", red.clean, red.e);
  check("🔴 負向：植入 fonts.ready.then(...) 必須 throw", red.planted);
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
