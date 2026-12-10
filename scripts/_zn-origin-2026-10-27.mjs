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
    this.profile = `/tmp/dl-tdorigin-${Date.now()}`;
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
 * 2026-10-27 複製自 _td-origin-2026-10-26.mjs 給 zenn 用（overflow-truncated 第 2 份）。差異：錯誤訊息帶 stack、固定 prefers-color-scheme、輸出到 captures/$SITE/。
 * 原檔頭：2026-10-26 原站實測：todoist.com 的截斷規則「真的有截」嗎？（overflow-truncated 第 1 份）
 *
 * 🔴 為什麼要這支（G-7／G-121）：styles.css 只證明**寫了** line-clamp。
 *    首頁 page.html 對到的截斷 class 只有 tile-body／blog-card-paragraph —— 其他卡片在內頁。
 *    逐頁量：每個帶截斷規則的元素 scrollHeight vs clientHeight（多行）、scrollWidth vs clientWidth（單行），
 *    看「有幾個真的被截了」與「全文是不是還在 DOM 裡」。
 *
 * 負向控制：把同一個元素的 line-clamp／text-overflow 拿掉（inline style 改 none／clip），
 *           被截的那幾個高度必須變大／省略號消失 —— 否則「被截」是別的東西（固定高度）造成的。
 *
 * 用法：node scripts/_td-origin-2026-10-26.mjs   輸出 captures/todoist/truncate-origin.json
 * ══════════════════════════════════════════════════════════════════════ */
import { writeFileSync } from "node:fs";
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}

const MEASURE = `(() => {
  const vis = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const out = { multi: [], single: [], lang: document.documentElement.lang };
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    const clamp = cs.webkitLineClamp || cs.getPropertyValue('-webkit-line-clamp');
    if (clamp && clamp !== 'none' && vis(e)) {
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      out.multi.push({ cls: (e.className && e.className.baseVal === undefined ? e.className : '').toString().slice(0, 70), tag: e.tagName, clamp, sh: e.scrollHeight, ch: e.clientHeight, lines: Math.round(e.clientHeight / lh), lh: Math.round(lh * 10) / 10, cut: e.scrollHeight > e.clientHeight + 1, textLen: e.textContent.trim().length, title: e.getAttribute('title'), blockSize: cs.blockSize, overflow: cs.overflow, display: cs.display });
    }
    if (cs.textOverflow === 'ellipsis' && vis(e)) {
      out.single.push({ cls: (e.className && e.className.baseVal === undefined ? e.className : '').toString().slice(0, 70), tag: e.tagName, ws: cs.whiteSpace, ov: cs.overflowX, sw: e.scrollWidth, cw: e.clientWidth, cut: e.scrollWidth > e.clientWidth + 1, minW: cs.minWidth, parentDisplay: e.parentElement ? getComputedStyle(e.parentElement).display : null, textLen: e.textContent.trim().length, title: e.getAttribute('title') });
    }
  }
  return out;
})()`;


/* 🔴 壓力測試（2026-10-26 加）：真實內容下截斷幾乎不觸發（6 頁 68 個多行只 3 個被截）——
 *    截斷是「內容變長時的保險」，用現有內容量是錯的量尺。
 *    把每個帶截斷規則的元素文字灌成 6 倍，量：
 *      多行：高度是否停在 clamp×行高（接住） vs 長高（沒接住）
 *      單行：scrollWidth > clientWidth 且父層／祖父層寬度沒變（接住） vs 撐破（flex 子項缺 min-width:0 的典型） */
const STRESS = `(() => {
  const vis = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const leaf = (e) => [...e.childNodes].every(n => n.nodeType === 3 || (n.nodeType === 1 && /^(B|I|EM|STRONG|SPAN|A|MARK|CODE|BR)$/.test(n.tagName)));
  const r = { multi: [], single: [] };
  const targets = [];
  for (const e of document.querySelectorAll('body *')) {
    if (!vis(e) || !leaf(e) || e.textContent.trim().length < 3) continue;
    const cs = getComputedStyle(e);
    const clamp = cs.webkitLineClamp;
    if (clamp && clamp !== 'none') targets.push(['m', e, cs]);
    else if (cs.textOverflow === 'ellipsis') targets.push(['s', e, cs]);
  }
  for (const [t, e, cs] of targets) {
    /* 2026-10-27：巢狀目標（外層改 textContent 會拔掉內層 span）⇒ 內層已脫離 DOM，跳過並計數 */
    if (!e.isConnected || !e.parentElement) { r.skippedDetached = (r.skippedDetached || 0) + 1; continue; }
    const txt = e.textContent.trim();
    const pw0 = e.parentElement.getBoundingClientRect().width, w0 = e.getBoundingClientRect().width, h0 = e.getBoundingClientRect().height;
    const gp = e.parentElement.parentElement; const gpw0 = gp ? gp.getBoundingClientRect().width : 0; const dw0 = document.documentElement.scrollWidth;
    e.textContent = (txt + ' ').repeat(6) + 'Supercalifragilisticexpialidocious_https://example.com/a/very/long/path/without/breaks';
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
    const rect = e.getBoundingClientRect();
    const pw1 = e.parentElement.getBoundingClientRect().width; const gpw1 = gp ? gp.getBoundingClientRect().width : 0; const dw1 = document.documentElement.scrollWidth; const out = dw1 > dw0 + 1 || rect.right > innerWidth + 1;
    const cls = String(e.className).slice(0, 60);
    if (t === 'm') r.multi.push({ cls, clamp: cs.webkitLineClamp, h0: Math.round(h0), h1: Math.round(rect.height), lines1: Math.round(e.clientHeight / lh), held: Math.round(e.clientHeight / lh) <= Number(cs.webkitLineClamp) && e.scrollHeight > e.clientHeight + 1, blew: out, parentGrew: gpw1 > gpw0 + 1 || pw1 > pw0 + 1 });
    else r.single.push({ cls, w0: Math.round(w0), w1: Math.round(rect.width), pw0: Math.round(pw0), pw1: Math.round(pw1), gpw0: Math.round(gpw0), gpw1: Math.round(gpw1), ellipsis: e.scrollWidth > e.clientWidth + 1, blew: out, parentGrew: pw1 > pw0 + 1 || gpw1 > gpw0 + 1, minW: cs.minWidth, ws: cs.whiteSpace, parentDisplay: getComputedStyle(e.parentElement).display });
    e.textContent = txt;
  }
  return r;
})()`;

/* 拿掉截斷後重量被截的那幾個（負向控制） */
const UNCLAMP = `(() => {
  const r = [];
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    const clamp = cs.webkitLineClamp;
    if (clamp && clamp !== 'none' && e.scrollHeight > e.clientHeight + 1) {
      const before = e.clientHeight;
      e.style.setProperty('-webkit-line-clamp', 'none', 'important');
      e.style.setProperty('line-clamp', 'none', 'important');
      e.style.setProperty('block-size', 'auto', 'important');
      e.style.setProperty('max-height', 'none', 'important');
      r.push({ cls: String(e.className).slice(0, 50), before, after: e.clientHeight });
    }
  }
  return r;
})()`;

const PAGES_TODOIST_UNUSED = {
  home: "https://api.example.com/",
  integrations: "https://api.example.com/integrations",
  features: "https://api.example.com/features",
  methods: "https://api.example.com/productivity-methods",
  templates: "https://api.example.com/templates",
  inspiration: "https://api.example.com/inspiration",
};
/* 換站：SITE=slug URLS="a b c" node … （候選比較用；預設跑 todoist） */
const PAGES_DEFAULT = { home: "https://api.example.com/", explore: "https://api.example.com/articles/explore", books: "https://api.example.com/books", topic: "https://api.example.com/topics/javascript" };
const PAGES = process.env.URLS ? Object.fromEntries(process.env.URLS.split(/\s+/).filter(Boolean).map((u, i) => [`p${i}`, u])) : PAGES_DEFAULT;
const SITE = process.env.SITE || "zenn";
const cdp = new CDP();
const out = { pages: {} };
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();
  /* 🔴 2026-10-27：本機 macOS 是深色外觀，headless 會回報 prefers-color-scheme: dark，Zenn 的 JS 因此套 dark-blue。固定成 light（未登入新訪客在淺色系統的預設路徑） */
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: process.env.SCHEME || "light" }] });
  for (const [k, url] of Object.entries(PAGES)) {
    for (const w of [1440, 390]) {
      await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
      await cdp.s("Page.navigate", { url }).catch((e) => console.log("  navigate:", e.message));
      await sleep(8000);
      /* 捲一輪觸發 lazy 區塊 */
      await cdp.evaluate(`(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); return 1; })()`).catch(() => {});
      await sleep(1200);
      const m = await cdp.evaluate(MEASURE);
      const st = await cdp.evaluate(STRESS);
      let un = [];
      if (w === 1440) un = await cdp.evaluate(UNCLAMP);
      out.pages[`${k}@${w}`] = { url, ...m, stress: st, unclamp: un };
      console.log(`     壓力：多行接住 ${st.multi.filter(x => x.held && !x.blew).length}/${st.multi.length}｜單行出省略號且不撐破 ${st.single.filter(x => x.ellipsis && !x.blew).length}/${st.single.length}（撐破 ${st.single.filter(x => x.blew).length}、父層變寬 ${st.single.filter(x => x.parentGrew).length}）`);
      const mc = m.multi.filter((x) => x.cut).length, sc = m.single.filter((x) => x.cut).length;
      console.log(`── ${k}@${w}  多行 ${mc}/${m.multi.length} 被截｜單行 ${sc}/${m.single.length} 被截｜負向 ${un.filter(u => u.after > u.before).length}/${un.length}`);
    }
  }
  const all = Object.values(out.pages);
  const multi = all.flatMap((p) => p.multi), single = all.flatMap((p) => p.single);
  const un = all.flatMap((p) => p.unclamp);
  console.log("\n═══ 斷言");
  check("多行截斷：至少 3 頁出現、合計 ≥ 10 個真的被截", new Set(all.filter(p => p.multi.some(x => x.cut)).map(p => p.url)).size >= 3 && multi.filter(x => x.cut).length >= 10, `被截 ${multi.filter(x => x.cut).length}/${multi.length}，頁數 ${new Set(all.filter(p => p.multi.some(x => x.cut)).map(p => p.url)).size}`);
  check("🔴 負向：拿掉 line-clamp 後被截的元素全部變高（截斷真的來自 line-clamp）", un.length > 0 && un.every((u) => u.after > u.before), `${un.filter(u => u.after > u.before).length}/${un.length}`);
  check("單行省略：至少 5 個真的被截", single.filter((x) => x.cut).length >= 5, `被截 ${single.filter(x => x.cut).length}/${single.length}`);
  const clampVals = [...new Set(multi.map((x) => x.clamp))].sort();
  check("行數不是單一值（至少 3 種：卡片按內容給不同行數）", clampVals.length >= 3, clampVals.join(","));
  const mismatch = multi.filter((x) => x.cut && Math.abs(x.lines - Number(x.clamp)) > 0);
  check("被截的元素實際行數 = line-clamp 值（沒被固定高度另外裁）", mismatch.length === 0, mismatch.slice(0, 4).map(x => `${x.cls.slice(0, 30)} clamp ${x.clamp} 實際 ${x.lines}`).join("｜") || "全對");
  const withTitle = [...multi, ...single].filter((x) => x.cut && x.title).length;
  out.titleOnCut = withTitle;
  console.log(`       ⚠ 觀察：被截元素帶 title 屬性 ${withTitle} 個（全文在 DOM 但無 hover 提示 ⇒ 看得到的使用者讀不到全文）`);
  const flexKids = single.filter((x) => /flex|grid/.test(x.parentDisplay || ""));
  console.log(`       ⚠ 觀察：單行省略在 flex/grid 子項 ${flexKids.length} 個，其中 min-width 非 auto ${flexKids.filter(x => x.minW !== "auto").length} 個`);
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
out.results = results;
out.measuredAt = new Date().toISOString();
writeFileSync(new URL(`../captures/${SITE}/truncate-origin.json`, import.meta.url), JSON.stringify(out, null, 2));
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
