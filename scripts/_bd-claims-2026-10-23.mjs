#!/usr/bin/env node
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
/* CDP 外殼沿用 _as-origin-2026-10-23.mjs（含 exit handler，見 scripts/LESSONS §十三）；說明見下方檔頭 */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/* CDP 外殼沿用 _gh-claims-2026-10-16.mjs（含 exit handler，見 scripts/LESSONS §十三）*/
class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-bdclaims-${Date.now()}`;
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
 * 2026-10-23 body-double bundle 主張驗證（開真瀏覽器量 bundle 自己的例頁）
 *
 * 主張：
 *   ① 4 個替身 face 存在，而且**省略的就是腳本判定可省的那幾項**
 *      （Display 沒 line-gap、Mono 沒 size-adjust 也沒 line-gap、Sans 四項全寫）
 *   ② 每組：例頁實際行高下的段高，替身與正式差 ≤ 一行；🔴 負向：沒替身時段高真的不同
 *   ③ 每組：line-height:normal 的行盒高，替身與正式差 ≤ 1px
 *   ③b 🔴 本份的新主張「省略是安全的」：
 *      Mono：替身寬 ＝ 裸 Courier New 寬（size-adjust 真的沒寫），且兩者與正式字型差 < 0.5%
 *      ⇒ 省掉 size-adjust 不是偷懶，是本來就對齊
 *   ④ 例頁 home.html：區塊元素 ＋ 整頁 scrollHeight，三個寬度加總，只剩替身跳 ≤ 2px；🔴 負向：沒替身真的會跳
 *   ⑤ auditStacks()：例頁 0 筆；🔴 負向：植入一個只寫 "Body Double Sans", Arial 的元素 ⇒ 抓到
 *   ⑥ 🔴 auditStretch()：例頁 0 筆；負向：植入 font-stretch:125% 卻用內文堆疊 ⇒ 抓到
 *   ⑦ 紅線：bundle.js 沒有 fonts.ready.then；🔴 負向：植入必須 throw
 *
 * 用法：node scripts/_bd-claims-2026-10-23.mjs
 * ══════════════════════════════════════════════════════════════════════ */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const B = join(ROOT, "bundles/body-double");

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}

const PAIRS = [
  { key: "Display", real: "Body Double Sans", fb: "Body Double Display Fallback", raw: "Verdana",     weight: 700, size: 36, lh: "45px",  stretch: "125%" },
  { key: "Sans400", real: "Body Double Sans", fb: "Body Double Sans Fallback",    raw: "Arial",       weight: 400, size: 16, lh: "24px",  stretch: "100%" },
  { key: "Sans600", real: "Body Double Sans", fb: "Body Double Sans Fallback",    raw: "Arial",       weight: 600, size: 16, lh: "24px",  stretch: "100%" },
  { key: "Mono",    real: "Body Double Mono", fb: "Body Double Mono Fallback",    raw: "Courier New", weight: 400, size: 14, lh: "21px",  stretch: "100%" },
];
const TEXT = "Astro powers the world's fastest marketing sites, blogs, e-commerce websites, and more";

const cdp = new CDP();
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: "file://" + join(B, "examples/home.html") });
  await sleep(2500);
  await cdp.evaluate("document.fonts.ready.then(() => 1)");

  console.log("① 替身 face 與省略");
  const faces = await cdp.evaluate(`[...document.fonts].map(f => ({ family: f.family.replace(/^"|"$/g,''), weight: f.weight,
    size: f.sizeAdjust, ascent: f.ascentOverride, descent: f.descentOverride, gap: f.lineGapOverride }))`);
  const fbs = faces.filter((f) => / Fallback$/.test(f.family));
  const by = (fam, w) => fbs.find((f) => f.family === fam && String(f.weight) === String(w));
  check("分母哨兵：4 個替身 face", fbs.length === 4, JSON.stringify(fbs.map((f) => `${f.family} ${f.weight} [${f.size},${f.ascent},${f.descent},${f.gap}]`)));
  const D = by("Body Double Display Fallback", 700), S4 = by("Body Double Sans Fallback", 400), S6 = by("Body Double Sans Fallback", 600), M = by("Body Double Mono Fallback", 400);
  check("Display：寫了 size／ascent／descent，省了 line-gap", D && D.size !== "100%" && D.ascent !== "normal" && D.descent !== "normal" && D.gap === "normal");
  check("Sans 400／600：四項全寫（line-gap 0% 壓掉 Arial 自己的 3.27%）", S4 && S6 && [S4, S6].every((f) => f.size !== "100%" && f.ascent !== "normal" && f.descent !== "normal" && f.gap === "0%"));
  check("Mono：只寫 ascent／descent（size-adjust 100%、line-gap normal）", M && M.size === "100%" && M.gap === "normal" && M.ascent !== "normal" && M.descent !== "normal");
  check("🔴 每個字重一組獨立數字（Sans 400 與 600 的 size-adjust 不同）", S4 && S6 && S4.size !== S6.size);

  console.log("\n②③ 三種排法逐對量");
  const rows = {};
  for (const p of PAIRS) {
    const r = await cdp.evaluate(`(async () => {
      const P = ${JSON.stringify(p)}, T = ${JSON.stringify(TEXT)};
      await document.fonts.load(P.weight + ' ' + P.size + 'px "' + P.real + '"');
      const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;';
      document.body.appendChild(host);
      const m = fam => {
        const base = 'font-family:"' + fam + '";font-weight:' + P.weight + ';font-size:' + P.size + 'px;font-stretch:' + P.stretch + ';font-synthesis:none;';
        const one = document.createElement('span'); one.style.cssText = base + 'white-space:nowrap;line-height:normal;display:inline-block;'; one.textContent = T;
        const pN = document.createElement('div'); pN.style.cssText = base + 'width:300px;line-height:normal;'; pN.textContent = T + ' ' + T;
        const pS = document.createElement('div'); pS.style.cssText = base + 'width:300px;line-height:' + P.lh + ';'; pS.textContent = T + ' ' + T;
        host.append(one, pN, pS);
        return { w: +one.getBoundingClientRect().width.toFixed(2), lineH: +one.getBoundingClientRect().height.toFixed(2),
                 paraN: +pN.getBoundingClientRect().height.toFixed(2), paraS: +pS.getBoundingClientRect().height.toFixed(2) };
      };
      const realLoaded = [...document.fonts].some(f => f.family.replace(/^"|"$/g,'') === P.real && f.status === 'loaded');
      const res = { real: m(P.real), fb: m(P.fb), raw: m(P.raw), realLoaded };
      host.remove(); return res;
    })()`);
    rows[p.key] = r;
    const d = (k, x) => +Math.abs(r[x][k] - r.real[k]).toFixed(2);
    console.log(`  ── ${p.key}（${p.real} ${p.weight} ${p.size}px stretch ${p.stretch}）`);
    for (const k of ["w", "lineH", "paraN", "paraS"]) console.log(`       ${k.padEnd(6)} real ${r.real[k]} ｜ fb ${r.fb[k]}（差 ${d(k, "fb")}）｜ raw ${r.raw[k]}（差 ${d(k, "raw")}）`);
    const lineLen = parseFloat(p.lh);
    check(`[${p.key}] 分母哨兵：正式字型 loaded`, r.realLoaded);
    check(`[${p.key}] 🔴 負向：沒有替身時，normal 行盒或任一段高真的不同`, d("lineH", "raw") >= 1 || d("paraN", "raw") > 0 || d("paraS", "raw") > 0,
      `行盒差 ${d("lineH", "raw")}、段高差 ${d("paraN", "raw")}／${d("paraS", "raw")}`);
    check(`[${p.key}] ② 例頁行高（${p.lh}）下段高差 ≤ 一行`, d("paraS", "fb") <= lineLen, `fb 差 ${d("paraS", "fb")}（raw ${d("paraS", "raw")}）`);
    check(`[${p.key}] ②b normal 行高下段高：替身不比沒替身遠`, d("paraN", "fb") <= d("paraN", "raw"), `fb ${d("paraN", "fb")} vs raw ${d("paraN", "raw")}`);
    check(`[${p.key}] ③ normal 行盒高差 ≤ 1px`, d("lineH", "fb") <= 1, `fb ${d("lineH", "fb")}（raw ${d("lineH", "raw")}）`);
  }
  /* ③c 🔴 負向控制②逼出來的：Sans 400 拿掉 line-gap-override: 0% ⇒ 16px 行盒 22→23（+1px），
     而 ③ 的門檻是 ≤ 1px ⇒ 照樣綠。只剩宣告層的 ① 紅 —— 也就是「量測層根本沒驗到 line-gap」。
     診斷（/tmp，14～96px）：差距隨字級線性長大（16px +1、48px +2、96px +3），16px 被整數取整吃掉。
     ⇒ 在 48px 與 96px 再量一次，而且要求 0 差（本份數字是從字型檔算的，理論上就該 0）。 */
  const big = await cdp.evaluate(`(async () => {
    const P = ${JSON.stringify(PAIRS)};
    const out = {};
    for (const p of P) {
      out[p.key] = {};
      for (const px of [48, 96]) {
        await document.fonts.load(p.weight + ' ' + px + 'px "' + p.real + '"');
        const m = fam => { const s = document.createElement('span');
          s.style.cssText = 'position:absolute;left:-9999px;white-space:nowrap;line-height:normal;display:inline-block;font-family:"' + fam + '";font-weight:' + p.weight + ';font-size:' + px + 'px;font-stretch:' + p.stretch + ';font-synthesis:none';
          s.textContent = 'Hamburgefonstiv'; document.body.appendChild(s); const h = s.getBoundingClientRect().height; s.remove(); return h; };
        out[p.key][px] = { real: m(p.real), fb: m(p.fb), raw: m(p.raw) };
      }
    }
    return out;
  })()`);
  for (const p of PAIRS) {
    const b = big[p.key];
    check(`[${p.key}] ③c 大字級 normal 行盒高：48px 與 96px 替身與正式 0 差`, b[48].fb === b[48].real && b[96].fb === b[96].real,
      `48px ${b[48].real}/${b[48].fb}/${b[48].raw}　96px ${b[96].real}/${b[96].fb}/${b[96].raw}（real/fb/raw）`);
  }
  const mono = rows.Mono;
  check("③b 🔴 Mono：替身寬 ＝ 裸 Courier New 寬（size-adjust 真的沒寫）", mono && Math.abs(mono.fb.w - mono.raw.w) < 0.01, `${mono?.fb.w} vs ${mono?.raw.w}`);
  check("③b 🔴 Mono：省 size-adjust 是安全的——裸 Courier New 與正式字型寬差 < 0.5%", mono && Math.abs(mono.raw.w - mono.real.w) / mono.real.w < 0.005,
    `${((Math.abs(mono.raw.w - mono.real.w) / mono.real.w) * 100).toFixed(3)}%`);

  console.log("\n④ 例頁：把正式字型從堆疊拿掉（390／768／1280；區塊元素＋整頁高）");
  let jFb = 0, jRaw = 0, dFb = 0, dRaw = 0, n = 0, restoredOk = true, sb = "", sc = "";
  for (const w of [390, 768, 1280]) {
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
    await sleep(500);
    const s = await cdp.evaluate(`(() => {
      const els = [...document.querySelectorAll('body *')].filter(e => [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim())
        && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'inline' && /Fallback/.test(getComputedStyle(e).fontFamily));
      const orig = els.map(e => getComputedStyle(e).fontFamily);
      const split = s => s.split(',').map(x => x.trim());
      const H = () => +els.reduce((s, e) => s + e.getBoundingClientRect().height, 0).toFixed(2);
      const doc = () => document.documentElement.scrollHeight;
      const set = k => els.forEach((e, i) => { e.style.fontFamily = split(orig[i]).slice(k).join(', '); });
      const a = H(), da = doc(); set(1); const b = H(), db = doc(); const sb = getComputedStyle(els[0]).fontFamily;
      set(2); const c = H(), dc = doc(); const sc = getComputedStyle(els[0]).fontFamily;
      els.forEach(e => e.style.removeProperty('font-family')); const d = H();
      return { n: els.length, a, b, c, d, da, db, dc, sb: sb.slice(0, 50), sc: sc.slice(0, 50) };
    })()`);
    console.log(`       ${w}px：${s.n} 個區塊 real ${s.a} ｜ 只剩替身 ${s.b} ｜ 沒替身 ${s.c} ｜ 整頁 ${s.da}/${s.db}/${s.dc}`);
    jFb += Math.abs(s.b - s.a); jRaw += Math.abs(s.c - s.a); dFb += Math.abs(s.db - s.da); dRaw += Math.abs(s.dc - s.da);
    n += s.n; restoredOk &&= Math.abs(s.d - s.a) < 1; sb = s.sb; sc = s.sc;
  }
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  console.log(`       加總：區塊 只剩替身跳 ${jFb.toFixed(1)} ｜ 沒替身跳 ${jRaw.toFixed(1)} ；整頁 ${dFb} ／ ${dRaw}`);
  check("分母哨兵：≥ 8 個區塊，改寫後第一順位真的是替身／系統字",
    n >= 8 && /Fallback/.test(sb.split(",")[0]) && !/Fallback|Body Double/.test(sc.split(",")[0]), `${sb} ｜ ${sc}`);
  check("還原無副作用", restoredOk);
  check("🔴 負向：沒有替身時例頁真的會跳（區塊 ≥ 2px）", jRaw >= 2, `${jRaw.toFixed(1)}px`);
  check("區塊：只剩替身跳 ≤ 2px", jFb <= 2, `${jFb.toFixed(1)}px`);
  check("整頁 scrollHeight：只剩替身跳 ≤ 2px", dFb <= 2, `${dFb}px（沒替身 ${dRaw}px）`);

  console.log("\n⑤⑥ auditStacks() ／ auditStretch()");
  const au = await cdp.evaluate(`(() => {
    const s0 = BodyDouble.auditStacks().length, t0 = BodyDouble.auditStretch().length;
    const a = document.createElement('p'); a.textContent = 'planted'; a.style.fontFamily = '"Body Double Sans", Arial, sans-serif';
    document.body.appendChild(a); const s1 = BodyDouble.auditStacks().length; a.remove();
    const b = document.createElement('p'); b.textContent = 'planted'; b.style.fontFamily = 'var(--bd-font-sans)'; b.style.fontStretch = '125%';
    document.body.appendChild(b); const t1 = BodyDouble.auditStretch().length; b.remove();
    const total = [...document.querySelectorAll('body *')].filter(e => e.textContent.trim()).length;
    return { s0, s1, s2: BodyDouble.auditStacks().length, t0, t1, t2: BodyDouble.auditStretch().length, total };
  })()`);
  check("分母哨兵：掃描範圍 > 15 個文字元素", au.total > 15, `total=${au.total}`);
  check("⑤ 例頁 auditStacks 0 筆", au.s0 === 0, JSON.stringify(au));
  check("⑤ 🔴 負向：植入「正式字型後直接接 Arial」⇒ 抓到；移除回 0", au.s1 >= 1 && au.s2 === 0);
  check("⑥ 例頁 auditStretch 0 筆", au.t0 === 0);
  check("⑥ 🔴 負向：植入「拉寬 125% 卻用內文堆疊」⇒ 抓到；移除回 0", au.t1 >= 1 && au.t2 === 0);

  console.log("\n⑦ 紅線：不准用 JS 等字型");
  const src = readFileSync(join(B, "components/components.bundle.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const red = await cdp.evaluate(`(() => {
    const r = {};
    try { BodyDouble.assertNoFontLoadingHacks(${JSON.stringify(src)}); r.clean = true; } catch (e) { r.clean = false; r.e = e.message; }
    try { BodyDouble.assertNoFontLoadingHacks('document.fonts.ready.then(() => 1)'); r.planted = false; } catch (e) { r.planted = true; }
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
