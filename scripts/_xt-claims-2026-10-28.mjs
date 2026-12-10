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
    this.profile = `/tmp/dl-xtclaims-${Date.now()}`;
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
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.text || "eval 失敗") + " " + (r.exceptionDetails.exception?.description || "").slice(0, 300));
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
 * 2026-10-28 xheight-tie 主張實測（metric-derived-spacing 第 2 份）
 * 兩張例頁（home、article）× 1280／390，淺色＋深色。
 * 負向控制：NEG=<名字> 注入 CSS 拆掉一個機制，對應斷言必須轉紅（_xt-negctl-2026-10-28.sh）。
 * 用法：node scripts/_xt-claims-2026-10-28.mjs     NEG=fsa node …
 *
 * 🔴 G-195：每條「所有 X 都 Y」旁邊都有「X 的數量 ≥ N」；寬度比對用要求的寬度不用 innerWidth。
 * 🔴 ex/cap/lh 一律用 <i style="height:1ex"> 讀算繪值，不用 document.fonts.check（G-151）。
 * ══════════════════════════════════════════════════════════════════════ */
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}
const B = path.resolve(new URL(".", import.meta.url).pathname, "..", "bundles", "xheight-tie");
const url = (f) => pathToFileURL(path.join(B, "examples", f)).href;
const NEG = process.env.NEG || "";
const NEG_CSS = {
  fsa:    "body, h1, h2, h3, strong, b, .xt-logo { font-size-adjust: none !important; }",
  tier:   "h1, h2, h3, strong, b { font-size-adjust: var(--xt-xh-body) !important; }",
  em:     ":root { --xt-flow: 0.75em !important; }",                /* 原站被蓋掉的舊值 */
  nudge:  ":root { --xt-icon-nudge: 0px !important; } .xt-searchlink svg { translate: none !important; }",
  sizeem: ".xt-icon { --xt-icon-size: 1em !important; }",
  trim:   ".xt-code__btn { text-box-trim: none !important; }",
  weight: ":root[data-color-scheme=dark] { --xt-weight-factor: 1 !important; }",
  minw:   ".xt-archive > .xt-main-col { min-inline-size: 30rem !important; }",
}[NEG] || "";

async function load(file, w, scheme = "light") {
  await cdp.s("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-color-scheme", value: scheme }] });
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: url(file) });
  await sleep(900);
  await cdp.evaluate(`(() => { try { localStorage.clear(); } catch (e) {} return 1; })()`);
  if (NEG_CSS) await cdp.evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(NEG_CSS)}; document.head.appendChild(s); return 1; })()`);
  await sleep(150);
}

const UNIT = `const unit = (el, u) => { const i = document.createElement('i'); i.style.cssText = 'display:block;position:absolute;visibility:hidden;width:0;height:1' + u; el.appendChild(i); const h = i.getBoundingClientRect().height; i.remove(); return h; };
  const unitAs = (el, u) => { const sp = document.createElement('span'); const cs = getComputedStyle(el); sp.style.font = cs.font; sp.style.fontSizeAdjust = cs.fontSizeAdjust; el.parentElement.appendChild(sp); const v = unit(sp, u); sp.remove(); return v; };`;

const cdp = new CDP();
try {
  console.log("Chrome", await cdp.launch());
  await cdp.newPage();

  /* ── ① ② x-height 依字重角色 ── */
  await load("article.html", 1280);
  const T = await cdp.evaluate(`(() => { ${UNIT}
    const rows = [];
    for (const [role, sel, exp] of [['body','article section p',.507],['strong','article strong',.514],['h2','article h2',.514],['h3','article h3',.514],['h1','article h1',.521]]) {
      const el = document.querySelector(sel); const cs = getComputedStyle(el);
      rows.push({ role, exp, fsa: cs.fontSizeAdjust, ratio: unit(el, 'ex') / parseFloat(cs.fontSize), fam: cs.fontFamily.split(',')[0], w: cs.fontWeight });
    }
    /* 換字型：同一段落換五個系統字型 */
    const p = document.querySelector('article section p');
    const swap = {};
    for (const f of ['Georgia', '"Times New Roman"', 'Arial', '"Courier New"', 'Verdana']) { p.style.fontFamily = f; swap[f] = unit(p, 'ex') / parseFloat(getComputedStyle(p).fontSize); }
    p.style.removeProperty('font-family');
    return { rows, swap };
  })()`);
  for (const r of T.rows) check(`① ${r.role} 的 x-height 比例 ＝ ${r.exp}（字重 ${r.w}）`, Math.abs(r.ratio - r.exp) <= 0.006, `computed fsa=${r.fsa} 實測 ex/fs=${r.ratio.toFixed(4)}（${r.fam}）`);
  const sw = Object.values(T.swap);
  check("② 換五個系統字型，內文 ex/fs 極差 ≤ 0.004", Math.max(...sw) - Math.min(...sw) <= 0.004, Object.entries(T.swap).map(([f, v]) => `${f}=${v.toFixed(4)}`).join(" "));
  const tiers = new Set(T.rows.map(r => r.fsa));  /* 用 computed 值分組；實測值四捨五入會把 .5132／.5137 拆成兩組 */
  check("② 三個字重角色是三個不同的比例", tiers.size === 3, [...tiers].join(" / "));

  /* ── ③ 段距 0.5lh —— 含行高不是 1.5em 的元素 ── */
  for (const [file, w] of [["home.html", 1280], ["article.html", 1280], ["home.html", 390]]) {
    await load(file, w);
    const S = await cdp.evaluate(`(() => {
      const kids = [...document.querySelectorAll('.xt-stack > * + *')].filter(e => !e.matches('h2, h3, h4, .xt-stack :is(h2,h3,h4) + p'));
      return kids.map(e => { const cs = getComputedStyle(e); return { tag: e.tagName.toLowerCase() + (e.className ? '.' + e.className.split(' ')[0] : ''), mbs: parseFloat(cs.marginBlockStart), lh: parseFloat(cs.lineHeight), fs: parseFloat(cs.fontSize) }; });
    })()`);
    check(`③ ${file}@${w} .xt-stack 段距樣本 ≥ 5`, S.length >= 5, `${S.length} 個`);
    check(`③ ${file}@${w} 段距全部 ＝ 0.5lh`, S.length >= 5 && S.every(s => Math.abs(s.mbs - s.lh / 2) <= 0.6), S.slice(0, 8).map(s => `${s.tag} ${s.mbs.toFixed(1)}/${s.lh.toFixed(1)}`).join(" ; "));
    const odd = S.filter(s => Math.abs(s.lh / s.fs - 1.5) > 0.05);
    if (file === "home.html" && w === 1280) {
      check("③ 行高不是 1.5em 的元素 ≥ 1（否則 0.75em 也會綠）", odd.length >= 1, odd.map(s => `${s.tag} lh/fs=${(s.lh / s.fs).toFixed(3)}`).join(" ; "));
      check("③ 那些元素的段距仍是 0.5lh", odd.length >= 1 && odd.every(s => Math.abs(s.mbs - s.lh / 2) <= 0.6), odd.map(s => `${s.mbs.toFixed(2)} vs ${(s.lh / 2).toFixed(2)}`).join(" ; "));
    }
  }

  /* ── ④ icon：尺寸 1.25cap、位移 0.5ex − 0.5cap、放大鏡反號 ── */
  await load("home.html", 1280);
  const I = await cdp.evaluate(`(() => { ${UNIT}
    const icons = [...document.querySelectorAll('.xt-icon:not(.xt-searchlink) svg')].map(s => { const cs = getComputedStyle(s); return { y: parseFloat((cs.translate.split(' ')[1]) ?? '0') || 0, h: s.getBoundingClientRect().height, ex: unitAs(s, 'ex'), cap: unitAs(s, 'cap') }; });
    const q = document.querySelector('.xt-searchlink svg'); const qc = getComputedStyle(q);
    return { icons, search: { y: parseFloat((qc.translate.split(' ')[1]) ?? '0') || 0, ex: unitAs(q, 'ex'), cap: unitAs(q, 'cap') } };
  })()`);
  check("④ icon 樣本 ≥ 4", I.icons.length >= 4, `${I.icons.length} 個`);
  check("④ icon 尺寸 ＝ 1.25cap", I.icons.length >= 4 && I.icons.every(i => Math.abs(i.h - 1.25 * i.cap) <= 0.5), I.icons.map(i => `${i.h.toFixed(2)}/${(1.25 * i.cap).toFixed(2)}`).join(" "));
  check("④ icon 位移 ＝ 0.5ex − 0.5cap（且非 0）", I.icons.length >= 4 && I.icons.every(i => Math.abs(i.y - (0.5 * i.ex - 0.5 * i.cap)) <= 0.3 && Math.abs(i.y) > 0.5), I.icons.map(i => `${i.y.toFixed(2)}/${(0.5 * i.ex - 0.5 * i.cap).toFixed(2)}`).join(" "));
  check("④ 放大鏡反號 ＝ 0.5cap − 0.5ex", Math.abs(I.search.y - (0.5 * I.search.cap - 0.5 * I.search.ex)) <= 0.3 && I.search.y > 0.5, `${I.search.y.toFixed(2)} vs ${(0.5 * I.search.cap - 0.5 * I.search.ex).toFixed(2)}`);

  /* ── ⑤ Copy 鈕：text-box-trim ⇒ 高度 ＝ 1cap ＋ 上下 .25em ── */
  await load("article.html", 1280);
  const C = await cdp.evaluate(`(() => { ${UNIT}
    const b = document.querySelector('.xt-code__btn'); const cs = getComputedStyle(b);
    return { h: b.getBoundingClientRect().height, cap: unit(b, 'cap'), fs: parseFloat(cs.fontSize), trim: cs.textBoxTrim, edge: cs.textBoxEdge };
  })()`);
  const expH = C.cap + 0.5 * C.fs;
  check("⑤ Copy 鈕高度 ＝ 1cap ＋ 0.5em（字面上下就是 padding）", Math.abs(C.h - expH) <= 1, `h=${C.h.toFixed(2)} 預期 ${expH.toFixed(2)}（trim=${C.trim} edge=${C.edge}）`);

  /* ── ⑥ 深色：token 跟著 color-scheme 走，字重 ×0.85 ── */
  for (const mode of ["media", "attr"]) {
    await load("home.html", 1280, mode === "media" ? "dark" : "light");
    if (mode === "attr") await cdp.evaluate(`(document.querySelector('.xt-theme input[value=dark]').click(), 1)`);
    await sleep(100);
    const D = await cdp.evaluate(`(() => ({ bg: getComputedStyle(document.querySelector('.xt-page')).backgroundColor, w: getComputedStyle(document.body).fontWeight, attr: document.documentElement.getAttribute('data-color-scheme') }))()`);
    check(`⑥ 深色（${mode === "media" ? "prefers-color-scheme" : "點 radio"}）頁底換成 hsl(30 3% 13%)`, D.bg === "rgb(34, 33, 32)", `${D.bg} attr=${D.attr}`);
    check(`⑥ 深色（${mode === "media" ? "prefers-color-scheme" : "點 radio"}）內文字重 ＝ 450×0.85`, Math.abs(parseFloat(D.w) - 382.5) <= 0.5, D.w);
  }
  /* 淺色 OS ＋ 使用者選淺色：字重回到 450 */
  await load("home.html", 1280, "dark");
  await cdp.evaluate(`(document.querySelector('.xt-theme input[value=light]').click(), 1)`);
  await sleep(100);
  const Lw = await cdp.evaluate(`getComputedStyle(document.body).fontWeight`);
  check("⑥ OS 深色但使用者選淺色 ⇒ 字重回 450", Lw === "450", Lw);

  /* ── ⑦ 窄螢幕不撐破（比對要求的寬度，不比 innerWidth —— G-195）── */
  for (const f of ["home.html", "article.html"]) {
    await load(f, 390);
    const O = await cdp.evaluate(`({ sw: document.documentElement.scrollWidth, iw: innerWidth })`);
    check(`⑦ ${f}@390 沒有水平捲動`, O.sw <= 391 && O.iw === 390, `scrollWidth=${O.sw} innerWidth=${O.iw}`);
  }
} catch (e) {
  console.error("💥", e.stack || e.message);
  process.exitCode = 2;
} finally {
  cdp.close();
}

/* ── ⑧ 靜態：bundle 不寫 @font-face size-adjust（被 font-size-adjust 抵銷，原站實測 ⑦）── */
const allCss = ["styles.css", "tokens/colors.css", "tokens/scale.css", "components/type.css", "components/layout.css", "components/components.css"].map(f => fs.readFileSync(path.join(B, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
check("⑧ bundle 沒有 @font-face size-adjust（與 font-size-adjust 重複）", !/size-adjust\s*:\s*[0-9]/.test(allCss.replace(/font-size-adjust/g, "")), "");
check("⑧ bundle 沒有寫死 px 的 font-size", !/font-size\s*:\s*[0-9.]+px/.test(allCss), "");

const bad = results.filter(r => !r.ok);
for (const r of bad) console.log("FAIL: " + r.name);
console.log(`\n${results.length - bad.length}/${results.length}`);
if (bad.length && !process.exitCode) process.exitCode = 1;
