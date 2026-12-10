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
    this.profile = `/tmp/dl-xtorigin-${Date.now()}`;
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
 * 2026-10-28 原站實測：clagnut.com 的 font-size-adjust「真的有在做事」嗎？
 * （metric-derived-spacing 第 2 份 xheight-tie）
 *
 * 🔴 為什麼要這支（G-7／G-121）：styles.css 只證明**寫了** font-size-adjust。
 *    主張是「x-height 由字型度量鎖住，換字型（fallback）時不變」。
 *    要證明它，必須在真瀏覽器裡把字型換掉，看 1ex 有沒有跟著變。
 *
 * 量測方式（不靠 document.fonts.check —— G-151／KNOWN-ISSUES 10-22）：
 *   在目標元素裡塞一個 <i style="display:block;height:1ex"> 讀高度 ⇒ 該元素實際的 x-height（px）
 *   同理 1cap、1lh。
 *
 * 判準（全部寫死預期，不寫當下資料）：
 *   ① body／h1／h2／h3／strong 的 computed font-size-adjust 為 0.507／0.521／0.514／0.514／0.514
 *   ② 有 adjust 時：把 font-family 換成 Georgia／Times／Arial／Courier，ex ÷ font-size 皆 ≈ adjust（誤差 ≤ 0.01）
 *   ③ 沒 adjust 時（植入 font-size-adjust:none）：同四個字型 ex 比值的極差 > 0.05 ⇒ 證明 ② 不是巧合
 *   ④ `.stack > * + *` 的 margin-block-start ＝ 0.5 × line-height
 *   ⑤ icon svg 的 translate y ＝ 0.5ex − 0.5cap（換算成 px 比對）
 *   ⑥ dark 下 body font-weight ＝ 450 × 0.85
 *   ⑦ @font-face size-adjust 在繼承 font-size-adjust 的元素上被抵銷
 *   ⑧ 原站 text-box-trim: both 是無效值
 *
 * 用法：node scripts/_xt-origin-2026-10-28.mjs
 * ══════════════════════════════════════════════════════════════════════ */

const URL_ = process.env.XT_URL || "https://api.example.com/";
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(`${ok ? "✅" : "❌"} ${name}  ${detail}`); };

const cdp = new CDP();
try {
  console.log("Chrome", await cdp.launch());
  await cdp.newPage();
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: URL_ });
  await sleep(6000);
  await cdp.evaluate("document.fonts.ready.then(()=>1)");

  const M = await cdp.evaluate(`(() => {
    const unit = (el, u) => { const i = document.createElement('i'); i.style.cssText = 'display:block;position:absolute;visibility:hidden;width:0;height:1' + u; el.appendChild(i); const h = i.getBoundingClientRect().height; i.remove(); return h; };
    const pick = (sel) => document.querySelector(sel);
    const out = {};
    const targets = { body: 'main .intro p:nth-of-type(2)', h1: 'h1', h2: 'h2', h3: 'h3', strong: 'strong' };
    out.fsa = {};
    for (const [k, sel] of Object.entries(targets)) {
      const el = pick(sel); if (!el) { out.fsa[k] = null; continue; }
      const cs = getComputedStyle(el);
      out.fsa[k] = { sel, fsa: cs.fontSizeAdjust, fs: parseFloat(cs.fontSize), ex: unit(el, 'ex'), fam: cs.fontFamily.split(',')[0] };
    }
    /* ② ③ 換字型 —— 在 body 段落上植入 */
    const p = pick(targets.body);
    const fams = ['Georgia', '"Times New Roman"', 'Arial', '"Courier New"', 'Literata'];
    out.swap = {};
    for (const mode of ['adjust', 'none']) {
      out.swap[mode] = {};
      for (const f of fams) {
        p.style.fontFamily = f;
        if (mode === 'none') p.style.fontSizeAdjust = 'none'; else p.style.removeProperty('font-size-adjust');
        const cs = getComputedStyle(p);
        out.swap[mode][f] = { ratio: unit(p, 'ex') / parseFloat(cs.fontSize), fsa: cs.fontSizeAdjust };
      }
    }
    p.style.removeProperty('font-family'); p.style.removeProperty('font-size-adjust');
    /* ④ .stack > * + * */
    const stackKids = [...document.querySelectorAll('.stack > * + *')].filter(e => getComputedStyle(e).marginBlockStart !== '0px' && !e.matches('h2,h3,h4,h5,h6,.stack h2+p,.stack h3+p,nav.pagination'));
    /* 🔴 nav.pagination 排除：原站 1151 行另有 margin-block-start: var(--textgrid-body)（1lh），不是 .stack 規則 */
    out.stack = stackKids.slice(0, 12).map(e => { const cs = getComputedStyle(e); return { tag: e.tagName + '.' + e.className, mbs: parseFloat(cs.marginBlockStart), lh: parseFloat(cs.lineHeight) }; });
    /* ⑤ icon */
    /* 🔴 ex/cap 在 svg 自己身上量（translate 的 ex/cap 是 svg 的 font）；svg 內 append <i> 不算繪 ⇒ 用 svg 的 font 開一個同層 span 量 */
    const unitAs = (el, u) => { const sp = document.createElement('span'); sp.style.font = getComputedStyle(el).font; sp.style.fontSizeAdjust = getComputedStyle(el).fontSizeAdjust; el.parentElement.appendChild(sp); const v = unit(sp, u); sp.remove(); return v; };
    out.icons = [...document.querySelectorAll('.icon:not(.searchlink) svg, li.icon svg')].slice(0, 6).map(s => { const cs = getComputedStyle(s); return { translate: cs.translate, ex: unitAs(s, 'ex'), cap: unitAs(s, 'cap') }; });
    out.searchSvg = (() => { const s = pick('.searchlink svg'); if (!s) return null; const cs = getComputedStyle(s); return { translate: cs.translate, ex: unitAs(s, 'ex'), cap: unitAs(s, 'cap') }; })();
    out.bodyWeight = getComputedStyle(document.body).fontWeight;
    out.fonts = [...document.fonts].map(f => f.family + ' ' + f.weight + ' ' + f.status);
    return out;
  })()`);

  console.log(JSON.stringify(M, null, 1));
  const EXP = { body: "0.507", h1: "0.521", h2: "0.514", h3: "0.514", strong: "0.514" };
  for (const [k, v] of Object.entries(EXP)) check(`① ${k} font-size-adjust`, M.fsa[k]?.fsa === v, `${M.fsa[k]?.sel} → ${M.fsa[k]?.fsa}（預期 ${v}）`);
  const adj = Object.entries(M.swap.adjust).map(([f, r]) => [f, r.ratio]);
  for (const [f, r] of adj) check(`② adjust 下 ${f} ex/fs ≈ 0.507`, Math.abs(r - 0.507) <= 0.01, r.toFixed(4));
  const none = Object.values(M.swap.none).map(r => r.ratio);
  const spread = Math.max(...none) - Math.min(...none);
  check("③ 沒 adjust 時 ex/fs 極差 > 0.05", spread > 0.05, `極差 ${spread.toFixed(4)}：` + Object.entries(M.swap.none).map(([f, r]) => `${f}=${r.ratio.toFixed(3)}`).join(" "));
  check("④ .stack 段距樣本 ≥ 3", M.stack.length >= 3, `${M.stack.length} 個`);
  check("④ .stack 段距 ＝ 0.5lh", M.stack.length >= 3 && M.stack.every(s => Math.abs(s.mbs - s.lh / 2) <= 0.6), M.stack.map(s => `${s.mbs.toFixed(1)}/${s.lh.toFixed(1)}`).join(" "));
  check("⑤ icon 樣本 ≥ 3", M.icons.length >= 3, `${M.icons.length} 個`);
  check("⑤ icon translate y ＝ 0.5ex − 0.5cap", M.icons.length >= 3 && M.icons.every(i => { const y = parseFloat(i.translate.split(" ")[1] ?? "0"); return Math.abs(y - (0.5 * i.ex - 0.5 * i.cap)) <= 0.3; }),
    M.icons.map(i => `${i.translate}｜預期 ${(0.5 * i.ex - 0.5 * i.cap).toFixed(2)}px`).join(" ; "));
  /* 搜尋鈕反號：原站 1284 行 translate: 0 calc(0.5cap - 0.5ex) —— 放大鏡往下移 */
  { const i = M.searchSvg; const y = parseFloat(i?.translate.split(" ")[1] ?? "NaN"); check("⑤b 搜尋 svg translate y ＝ 0.5cap − 0.5ex（反號）", i && Math.abs(y - (0.5 * i.cap - 0.5 * i.ex)) <= 0.3, `${i?.translate}｜預期 ${(0.5 * i.cap - 0.5 * i.ex).toFixed(2)}px`); }


  /* ⑦ @font-face size-adjust: 95.2% 在「繼承了 font-size-adjust」的元素上還有沒有作用？
     做法：用同一個 woff2 再宣告一個沒有 size-adjust 的 face（PlexNoAdj），兩者並排量 ex 與字寬 */
  const S = await cdp.evaluate(`(async () => {
    const st = document.createElement('style');
    st.textContent = "@font-face{font-family:PlexNoAdj;src:url('/fonts/Plex-Sans-var.woff2') format('woff2');font-weight:1 1000;font-stretch:50% 200%}";
    document.head.appendChild(st);
    await document.fonts.load('450 20px PlexNoAdj'); await document.fonts.load('450 20px \\"Plex Sans\\"');
    const host = document.querySelector('main .intro p:nth-of-type(2)');
    const mk = (fam, fsa) => { const sp = document.createElement('span'); sp.textContent = 'Hamburgefonstiv xxxxx'; sp.style.fontFamily = fam; sp.style.whiteSpace = 'nowrap'; if (fsa) sp.style.fontSizeAdjust = fsa; host.appendChild(sp);
      const i = document.createElement('i'); i.style.cssText = 'display:inline-block;width:0;height:1ex'; sp.appendChild(i);
      const r = { w: sp.getBoundingClientRect().width - 0, ex: i.getBoundingClientRect().height, fsa: getComputedStyle(sp).fontSizeAdjust }; sp.remove(); return r; };
    return { inheritAdj: mk('"Plex Sans"'), inheritNoAdj: mk('PlexNoAdj'), noneAdj: mk('"Plex Sans"', 'none'), noneNoAdj: mk('PlexNoAdj', 'none'),
      faces: [...document.fonts].filter(f => /Plex/.test(f.family)).map(f => f.family + ' ' + f.status) };
  })()`);
  console.log("⑦", JSON.stringify(S));
  const r1 = S.inheritAdj.w / S.inheritNoAdj.w, r2 = S.noneAdj.w / S.noneNoAdj.w;
  check("⑦a 沒有 font-size-adjust 時 size-adjust 95.2% 有作用（寬度比 ≈ .952）", Math.abs(r2 - 0.952) <= 0.01, r2.toFixed(4));
  check("⑦b 繼承 font-size-adjust .507 時 size-adjust 被抵銷（寬度比 ≈ 1）", Math.abs(r1 - 1) <= 0.005, r1.toFixed(4) + `（ex ${S.inheritAdj.ex} vs ${S.inheritNoAdj.ex}）`);

  /* ⑧ 原站 Copy 鈕寫的是 `text-box-trim: both` —— 規格值是 trim-both／trim-start／trim-end／none。
     capture 的 styles.css（CSSOM 序列化）裡這條**不見了**、只剩 text-box-edge ⇒ 驗它是不是無效值被丟掉 */
  const TB = await cdp.evaluate(`({ both: CSS.supports('text-box-trim', 'both'), trimBoth: CSS.supports('text-box-trim', 'trim-both'),
    ruleHasTrim: [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } })
      .filter(r => r.selectorText && r.selectorText.includes('code-block__header button')).map(r => r.style.getPropertyValue('text-box-trim') || '(空)') })`);
  check("⑧ 原站 `text-box-trim: both` 是無效值（瀏覽器丟掉）", TB.both === false && TB.trimBoth === true && TB.ruleHasTrim.every(v => v === "(空)") && TB.ruleHasTrim.length >= 1, JSON.stringify(TB));

  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await sleep(500);
  const w = await cdp.evaluate("getComputedStyle(document.body).fontWeight");
  check("⑥ dark 下 body font-weight ＝ 450×0.85", Math.abs(parseFloat(w) - 382.5) <= 0.5, `${w}`);
} catch (e) {
  console.error("💥", e.stack || e.message);
  process.exitCode = 2;
} finally {
  cdp.close();
}
const bad = results.filter(r => !r.ok).length;
console.log(`\n${results.length - bad}/${results.length}`);
if (bad && !process.exitCode) process.exitCode = 1;
