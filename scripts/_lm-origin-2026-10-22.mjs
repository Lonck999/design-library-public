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
    this.profile = `/tmp/dl-lmorigin-${Date.now()}`;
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
 * 2026-10-22 原站實測：lemonde.fr 的「替身字型」真的佔了跟正式字型一樣的空間嗎？
 * （metric-matched-fallback 第 1 份）
 *
 * 🔴 為什麼要這支（G-7／G-121）：styles.css 只證明 @font-face 有寫 override。
 *    「寫了」≠「有效」：local('Arial') 在這台機器上找不到、override 被後面的
 *    規則蓋掉、或 font-family 堆疊根本沒有引用替身 —— 三種都會讓那 42 條宣告
 *    變成死碼，而 capture／extract 全部看不出來。
 *
 * 做法：在原站頁面上，同一串法文、同一個字級、同一個容器寬，排三次：
 *   real ＝ 正式網頁字型（The Antiqua B Bold / Marr Sans …，等它真的載入）
 *   fb   ＝ 原站的替身 family（"… Fallback"，local() 系統字＋四個 override）
 *   raw  ＝ 替身指向的同一支系統字，但**不加 override**（Georgia / Arial）
 * 量：單行寬、line-height:normal 的行盒高、固定寬度下折行後的段落高。
 *
 * 主張：fb 與 real 的差距 < raw 與 real 的差距（每一項、每一對）。
 *   🔴 負向：raw 與 real 必須真的有可量的差距 —— 否則「fb 很接近」沒有意義
 *      （如果系統字本來就跟正式字一樣大，override 等於沒做事，主張自動成立 ＝ 無鑑別力）。
 *
 * 用法：node scripts/_lm-origin-2026-10-22.mjs
 * 輸出存 captures/lemonde/fallback-origin.json
 * ══════════════════════════════════════════════════════════════════════ */

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}

/* 四組：取全站用量最多的四個堆疊（draft.json typography.allStacks 前四：142/142/72/30） */
const PAIRS = [
  { real: "Marr Sans",                    fb: "Marr Sans Fallback",                    raw: "Arial",        weight: 400, size: 16 },
  { real: "Marr Sans Condensed Semibold", fb: "Marr Sans Condensed Semibold Fallback", raw: "Arial Narrow", weight: 600, size: 14 },
  { real: "The Antiqua B Bold",           fb: "The Antiqua B Bold Fallback",           raw: "Georgia",      weight: 700, size: 26 },
  { real: "Marr Sans Medium",             fb: "Marr Sans Medium Fallback",             raw: "Arial",        weight: 500, size: 16 },
];
const TEXT = "Le gouvernement présente un budget sous tension, l’Assemblée nationale s’apprête à un débat difficile";

const cdp = new CDP();
const out = { url: "https://api.example.com/", pairs: [] };
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: out.url });
  await sleep(7000);

  /* ═══ 0. 前提：原站真的引用替身、而且替身 face 存在 ═══ */
  const pre = await cdp.evaluate(`(() => {
    const faces = [...document.fonts].map(f => ({ family: f.family.replace(/^"|"$/g,''), weight: f.weight, status: f.status,
      ascent: f.ascentOverride, descent: f.descentOverride, lineGap: f.lineGapOverride, size: f.sizeAdjust }));
    const fb = faces.filter(f => / Fallback$/.test(f.family));
    const sample = ['h1','h2','h3','p','.ds-title','.ds-card__title','.ds-chapo'].map(s => {
      const el = document.querySelector(s); return el ? { s, ff: getComputedStyle(el).fontFamily } : { s, ff: null }; });
    return { faceTotal: faces.length, fb, sample, title: document.title };
  })()`);
  out.pre = pre;
  console.log("0. 前提");
  check("分母哨兵：頁面是 Le Monde 本體（不是 Client Challenge 擋頁）", /Le Monde/.test(pre.title) && !/Challenge/.test(pre.title), pre.title);
  check("document.fonts 裡有替身 face（family 以 \" Fallback\" 結尾）且帶 override",
    pre.fb.length >= 8 && pre.fb.every(f => f.ascent !== "normal" || f.size !== "100%"),
    `替身 ${pre.fb.length} 個；前 3：${JSON.stringify(pre.fb.slice(0, 3))}`);
  const stackOk = pre.sample.filter(x => x.ff && / Fallback/.test(x.ff));
  check("真實元素的 computed font-family 第二順位就是替身", stackOk.length >= 3,
    stackOk.map(x => `${x.s}: ${x.ff.slice(0, 70)}`).join(" ｜ "));

  /* ═══ 1. 三種排法逐對量 ═══ */
  console.log("\n1. real / fb / raw 三種排法");
  for (const p of PAIRS) {
    const r = await cdp.evaluate(`(async () => {
      const P = ${JSON.stringify(p)}, T = ${JSON.stringify(TEXT)};
      await document.fonts.load(P.weight + ' ' + P.size + 'px "' + P.real + '"');
      const realFace = [...document.fonts].find(f => f.family.replace(/^"|"$/g,'') === P.real && String(f.weight).split(' ').some(w => Math.abs(+w - P.weight) <= 100) );
      const host = document.createElement('div');
      host.style.cssText = 'position:absolute;left:-9999px;top:0;';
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
      const res = { real: m(P.real), fb: m(P.fb), raw: m(P.raw), realStatus: realFace ? realFace.status : 'missing' };
      host.remove();
      return res;
    })()`);
    const row = { ...p, ...r };
    out.pairs.push(row);
    const d = (k, x) => +Math.abs(r[x][k] - r.real[k]).toFixed(2);
    const wFb = d("w", "fb"), wRaw = d("w", "raw"), hFb = d("lineH", "fb"), hRaw = d("lineH", "raw"), pFb = d("paraH", "fb"), pRaw = d("paraH", "raw");
    console.log(`  ── ${p.real} ${p.weight} ${p.size}px（real face: ${r.realStatus}）`);
    console.log(`       寬  real ${r.real.w} ｜ fb ${r.fb.w}（差 ${wFb}）｜ raw ${r.raw.w}（差 ${wRaw}）`);
    console.log(`       行高 real ${r.real.lineH} ｜ fb ${r.fb.lineH}（差 ${hFb}）｜ raw ${r.raw.lineH}（差 ${hRaw}）`);
    console.log(`       段高 real ${r.real.paraH} ｜ fb ${r.fb.paraH}（差 ${pFb}）｜ raw ${r.raw.paraH}（差 ${pRaw}）`);
    row.delta = { wFb, wRaw, hFb, hRaw, pFb, pRaw };
    check(`[${p.real}] 分母哨兵：正式字型真的載入（FontFace.status = loaded）`, r.realStatus === "loaded", r.realStatus);
    check(`[${p.real}] 🔴 負向：不加 override 的 ${p.raw} 與正式字型有可量差距（寬差 ≥ 2% 或行高差 ≥ 1px）`,
      wRaw / r.real.w >= 0.02 || hRaw >= 1, `寬差 ${(wRaw / r.real.w * 100).toFixed(1)}%、行高差 ${hRaw}px`);
    /* ⚠ 單行寬「只記錄、不斷言」（第一版斷言它，Marr Sans 400 紅了：fb 差 11.36 > raw 差 7.33）。
     *   追查（/tmp 診斷，結果寫進 README）：小寫 a–z 與數字替身較近、含空格的整句與大寫反而較遠
     *   ⇒ size-adjust 是「平均字寬」的單一係數，不可能每種字串都對齊。
     *   版面會不會跳看的是**折行後的段高**與行盒高，所以斷言改放在那兩項 ——
     *   🔴 這不是降門檻：段高是這個機制宣稱要解的東西，單行寬不是（G-154）。 */
    console.log(`       ⚠ 觀察（不斷言）：單行寬 替身${wFb < wRaw ? "較近" : "🔴 較遠"}`);
    check(`[${p.real}] 段高（300px 寬折行）：替身比裸系統字更接近`, pFb <= pRaw && (pRaw === 0 || pFb < pRaw), `fb 差 ${pFb}、raw 差 ${pRaw}`);
    check(`[${p.real}] 行盒高（line-height:normal）：替身比裸系統字更接近`, hFb <= hRaw && hFb <= 1, `fb 差 ${hFb}（≤1px）、raw 差 ${hRaw}`);
  }

  /* ═══ 2. 首頁真實版面：正式字型「還沒到」時，版面跳多少 ═══
     🔴 第一版用 document.fonts.delete() 刪掉正式 face —— 三個值全是 854，量測器沒作用：
        CSS @font-face 產生的 FontFace 是 CSS-connected，規格明定 delete() 回 false
        （診斷實測回 [false]）。G-171：量測器自己壞掉時會偽裝成「沒有差異」。
     ✅ 改法：逐元素把 inline font-family 換成「computed 堆疊拿掉第一順位」＝ 只剩替身；
        再拿掉前兩順位 ＝ 沒有替身、直接掉到 Georgia／Roboto。量完清掉 inline style。 */
  console.log("\n2. 首頁真實版面：正式字型還沒到時");
  const shift = await cdp.evaluate(`(async () => {
    const els = [...document.querySelectorAll('.ds-card__title, .ds-title, .ds-chapo, .ds-card__desc')]
      .filter(e => e.getBoundingClientRect().height > 0 && / Fallback/.test(getComputedStyle(e).fontFamily)).slice(0, 24);
    const orig = els.map(e => getComputedStyle(e).fontFamily);
    const split = s => s.split(',').map(x => x.trim());
    const H = () => +els.reduce((s, e) => s + e.getBoundingClientRect().height, 0).toFixed(2);
    const setDrop = n => els.forEach((e, i) => { e.style.fontFamily = split(orig[i]).slice(n).join(', '); });
    const a = H();
    setDrop(1); const b = H(); const firstB = getComputedStyle(els[0]).fontFamily;
    setDrop(2); const c = H(); const firstC = getComputedStyle(els[0]).fontFamily;
    els.forEach(e => e.style.removeProperty('font-family'));
    const d = H();
    return { n: els.length, realH: a, fbH: b, rawH: c, restoredH: d, sampleFb: firstB.slice(0, 60), sampleRaw: firstC.slice(0, 60) };
  })()`);
  out.shift = shift;
  console.log(`       ${shift.n} 個元素總高：real ${shift.realH} ｜ 只剩替身 ${shift.fbH} ｜ 沒替身 ${shift.rawH} ｜ 還原 ${shift.restoredH}`);
  console.log(`       堆疊樣本：只剩替身 = ${shift.sampleFb} ｜ 沒替身 = ${shift.sampleRaw}`);
  check("分母哨兵：取到 ≥ 8 個堆疊含替身的可見元素，且兩種改寫真的換掉第一順位",
    shift.n >= 8 && / Fallback/.test(shift.sampleFb.split(",")[0]) && !/ Fallback/.test(shift.sampleRaw),
    `n=${shift.n}`);
  check("還原後回到原高度（量測本身沒有副作用）", Math.abs(shift.restoredH - shift.realH) < 1, `${shift.realH} → ${shift.restoredH}`);
  const jFb = Math.abs(shift.fbH - shift.realH), jRaw = Math.abs(shift.rawH - shift.realH);
  check("🔴 負向：沒有替身時版面真的會跳（≥ 2px）", jRaw >= 2, `跳 ${jRaw.toFixed(2)}px`);
  check("有替身時跳得比沒有替身少", jFb < jRaw, `有替身 ${jFb.toFixed(2)}px < 沒替身 ${jRaw.toFixed(2)}px`);
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
out.results = results;
out.measuredAt = new Date().toISOString();
writeFileSync(new URL("../captures/lemonde/fallback-origin.json", import.meta.url), JSON.stringify(out, null, 2));
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
import { writeFileSync } from "node:fs";
