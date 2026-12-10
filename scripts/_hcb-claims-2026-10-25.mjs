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
    this.profile = `/tmp/dl-hcclaims-${Date.now()}`;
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
 * 2026-10-25 bundle 主張實測：hard-copy 的紙上版本真的成立嗎？（print-adaptive 第 2 份）
 *
 * 同一頁量：screen（1280）／print（673px＝paper-trail 的 A4 版心 178mm；本份 @page 邊界 18mm ⇒ 真紙版心 ≈ 658px，673 偏寬鬆，真紙證據看 PDF）。
 * 🔴 每一條「print 下成立」都配一條「screen 下不成立」。
 * ⑦ 深色主題 × 紙：把 <html> 換成 hc-theme-night 再量 print —— 紙上必須仍是白紙黑字。
 *
 * 用法：node scripts/_hcb-claims-2026-10-25.mjs [bundle 名，預設 hard-copy]
 * ══════════════════════════════════════════════════════════════════════ */
import { writeFileSync as _w, readFileSync as _r } from "node:fs";
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}
const BUNDLE = process.argv[2] || "hard-copy";
const url = new URL(`../bundles/${BUNDLE}/examples/article.html`, import.meta.url).href;

const M = `(() => {
  const vis = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0 && r.width > 0; };
  /* 偽元素「有沒有出現」同時看 content 與 display（G-193） */
  const aft = (e) => { const cs = getComputedStyle(e, '::after'); return cs.display === 'none' ? 'none' : cs.content; };
  const hasUrl = (c) => c && c !== 'none' && c !== 'normal' && /\\((https?:)?\\/\\//.test(c);
  const q = (s) => [...document.querySelectorAll(s)];
  const p = q('.hc-body > p').find(vis);
  const pcs = getComputedStyle(p);
  const h1 = getComputedStyle(document.querySelector('.hc-h1')), h2 = getComputedStyle(document.querySelector('.hc-h2')), h3 = getComputedStyle(document.querySelector('.hc-h3'));
  const ext = q('.hc-body .hc-ext:not(.hc-ext--free)').filter(e => vis(e) && !e.closest('.hc-nourl'));
  const pf = document.querySelector('.hc-printfooter');
  const gone = ['.hc-toolbar', '.hc-theme-switch', '.hc-navbox', '.hc-hatnote', '.hc-editsection', '.hc-backlink', '.hc-collapsible__toggle', '.hc-footer', '.hc-portal'];
  const root = getComputedStyle(document.documentElement);
  return {
    p: { size: pcs.fontSize, lh: pcs.lineHeight, fam: pcs.fontFamily, align: pcs.textAlign, orphans: pcs.orphans, widows: pcs.widows, color: pcs.color },
    h1: { size: h1.fontSize, fam: h1.fontFamily }, h2: { size: h2.fontSize, lh: h2.lineHeight, fam: h2.fontFamily, breakAfter: h2.breakAfter }, h3: { size: h3.fontSize, fam: h3.fontFamily },
    ext: ext.map(a => ({ href: a.getAttribute('href'), after: aft(a) })),
    free: q('.hc-ext--free').filter(vis).map(a => aft(a)),
    nourl: q('.hc-nourl .hc-ext').filter(vis).map(a => aft(a)),
    wiki: q('.hc-body .hc-wikilink').filter(vis).map(a => aft(a)),
    refs: q('.hc-ref a').filter(vis).map(a => aft(a)),
    linkColor: getComputedStyle(q('.hc-body > p .hc-wikilink')[0]).color,
    pf: { visible: vis(pf), text: pf.textContent.trim() },
    gone: Object.fromEntries(gone.map(s => [s, q(s).filter(vis).length])),
    navVisible: q('nav').filter(vis).length,
    collapsed: vis(document.querySelector('.hc-collapsible[data-collapsed] .hc-collapsible__content')),
    tbl: getComputedStyle(document.querySelector('.hc-table')).breakInside,
    th: getComputedStyle(document.querySelector('.hc-table th')).backgroundColor,
    fig: getComputedStyle(document.querySelector('.hc-figure')).breakInside,
    ink: { base: root.getPropertyValue('--hc-ink').trim(), scheme: root.colorScheme, bodyBg: getComputedStyle(document.body).backgroundColor, bodyColor: getComputedStyle(document.body).color },
    overflowEls: q('.hc-body *').filter(e => vis(e) && e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).length,
    vw: document.documentElement.clientWidth,
    navTitle: (() => { const t = document.querySelector('.hc-navbox__title'); const c = getComputedStyle(t); return { bg: c.backgroundColor, color: c.color }; })(),
  };
})()`;

const cdp = new CDP();
const out = { bundle: BUNDLE };
try {
  console.log(`瀏覽器: ${await cdp.launch()}   bundle=${BUNDLE}\n`);
  await cdp.newPage();
  const go = async (media, w, night) => {
    await cdp.s("Emulation.setEmulatedMedia", { media: "" });
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Page.navigate", { url });
    await sleep(1200);
    await cdp.evaluate(`localStorage.clear(); HardCopy.setTheme(document, ${JSON.stringify(night ? "night" : "day")}); 1`);
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 950, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Emulation.setEmulatedMedia", { media });
    await sleep(400);
    return cdp.evaluate(M);
  };
  const S = await go("", 1280, false), P = await go("print", 673, false);
  const NS = await go("", 1280, true), NP = await go("print", 673, true);
  Object.assign(out, { S, P, NS, NP });

  console.log("① ② 排版換成紙");
  check("🔴 負向：screen 下正文無襯線 16px／26px", /^sans-serif$/.test(S.p.fam) && S.p.size === "16px" && S.p.lh === "26px", `${S.p.size}/${S.p.lh} ${S.p.fam}`);
  check("print 下正文 12pt／16pt（16px／21.33px）襯線、左右對齊", P.p.size === "16px" && Math.abs(parseFloat(P.p.lh) - 21.333) < .1 && /Libertine/.test(P.p.fam) && P.p.align === "justify", `${P.p.size}/${P.p.lh} ${P.p.fam.slice(0, 20)} ${P.p.align}`);
  check("print 下 h3 無襯線 14pt（18.67px）——紙上小標與正文字族相反", /^sans-serif$/.test(P.h3.fam) && Math.abs(parseFloat(P.h3.size) - 18.667) < .1, `${P.h3.size} ${P.h3.fam}`);
  check("print 下 h2 仍是襯線 18pt（24px）、行高 24pt（32px）——原站 h2 不在無襯線清單", /Libertine/.test(P.h2.fam) && P.h2.size === "24px" && P.h2.lh === "32px", `${P.h2.size}/${P.h2.lh} ${P.h2.fam.slice(0, 20)}`);
  check("print 下 h1 25pt（33.33px）", Math.abs(parseFloat(P.h1.size) - 33.333) < .1, P.h1.size);
  check("print 下 p orphans／widows 3、h2 break-after avoid", P.p.orphans === "3" && P.p.widows === "3" && P.h2.breakAfter === "avoid", `${P.p.orphans}/${P.p.widows} ${P.h2.breakAfter}`);

  console.log("③ 連結：只有外部連結印網址");
  check("🔴 負向：screen 下外部連結不印網址", S.ext.length >= 3 && S.ext.every(x => !/\(/.test(x.after) || x.after === "none"), S.ext.map(x => x.after).join(" | "));
  check("print 下外部連結全部印網址", P.ext.length >= 3 && P.ext.every(x => /\((https?:)?\/\//.test(x.after)), `${P.ext.filter(x => /\(/.test(x.after)).length}/${P.ext.length}`);
  const proto = P.ext.filter(x => x.href.startsWith("//"));
  check("print 下協定相對網址（//…）補上 https:", proto.length >= 1 && proto.every(x => x.after.includes("(https://")), proto.map(x => x.after).join(" | "));
  const abs = P.ext.filter(x => /^https?:/.test(x.href));
  check("print 下絕對網址不重複補 https:", abs.length >= 1 && abs.every(x => !x.after.includes("https:https:")), abs.slice(0, 1).map(x => x.after).join(""));
  /* 第一版門檻 >= 5 紅（0/2）：紙上可見的內部連結只有正文的；hatnote／navbox／portal 裡的在紙上本來就藏掉。
   * 門檻寫高了，不是設計錯 ⇒ 例頁正文補兩個內部連結（DIN 476、ISO 216），門檻改 >= 3。 */
  check("print 下內部連結一個都不印網址", P.wiki.length >= 3 && P.wiki.every(c => !/\(/.test(c) || c === "none"), `${P.wiki.filter(c => /\(/.test(c) && c !== "none").length}/${P.wiki.length}`);
  check("print 下裸網址連結（文字就是網址）不重印", P.free.length >= 1 && P.free.every(c => !/\(/.test(c) || c === "none"), P.free.join(" | "));
  check("print 下 .hc-nourl 底下的外部連結不展開", P.nourl.length >= 1 && P.nourl.every(c => !/\(/.test(c) || c === "none"), P.nourl.join(" | "));
  check("print 下註腳上標保留、不印網址", P.refs.length >= 3 && P.refs.every(c => !/\(/.test(c) || c === "none"), `${P.refs.length} 個`);
  check("print 下連結字色跟正文（不是藍）", P.linkColor === P.p.color && S.linkColor !== S.p.color, `${S.linkColor} → ${P.linkColor}（p ${P.p.color}）`);

  console.log("④ 出處");
  check("🔴 負向：screen 下 printfooter 不可見", !S.pf.visible, String(S.pf.visible));
  check("print 下 printfooter 可見且指向固定版本（oldid）", P.pf.visible && /oldid=\d+/.test(P.pf.text), P.pf.text.slice(0, 90));

  console.log("⑤ 紙上消失");
  check("🔴 負向：screen 下這些都看得到", Object.values(S.gone).every(n => n > 0), JSON.stringify(S.gone));
  check("print 下全部消失（含 portal 框 —— 特異度比 .hc-noprint 高）", Object.values(P.gone).every(n => n === 0), JSON.stringify(P.gone));
  check("print 下 <nav> 全部消失", S.navVisible > 0 && P.navVisible === 0, `${S.navVisible} → ${P.navVisible}`);
  check("🔴 負向：screen 下收起的內容不可見", !S.collapsed, String(S.collapsed));
  check("print 下收起的內容展開", P.collapsed, String(P.collapsed));

  console.log("⑥ 分頁與墨水");
  check("print 下表格、圖 break-inside: avoid", P.tbl === "avoid" && P.fig === "avoid" && S.tbl !== "avoid", `screen ${S.tbl} → ${P.tbl}／fig ${P.fig}`);
  check("print 下表頭底色白", P.th === "rgb(255, 255, 255)" && S.th !== P.th, `${S.th} → ${P.th}`);
  check("print 下沒有元素超出紙寬（673px）", P.overflowEls === 0, `${P.overflowEls}（vw ${P.vw}）`);

  console.log("⑦ 深色主題 × 紙");
  check("🔴 負向：screen 下 night 真的是深色", NS.ink.scheme === "dark" && NS.ink.bodyBg === "rgb(16, 20, 24)", `${NS.ink.scheme} bg ${NS.ink.bodyBg} ink ${NS.ink.base}`);
  check("print 下 night 不上紙：白底、純黑字、color-scheme 非 dark", NP.ink.bodyBg === "rgb(255, 255, 255)" && NP.ink.bodyColor === "rgb(0, 0, 0)" && NP.ink.scheme !== "dark", `${NP.ink.scheme} bg ${NP.ink.bodyBg} color ${NP.ink.bodyColor}`);
  check("print 下 token 整組不存在（--hc-ink 空字串）——原站同形", NP.ink.base === "" && P.ink.base === "", `day "${P.ink.base}" / night "${NP.ink.base}"`);
  /* Claude 看 night 截圖抓出：navbox 標題白字壓 #ccf。原站 night 下 background/color inherit。 */
  check("night 螢幕：navbox 標題不保留寫死的淺紫底（inherit 頁面深色）", NS.navTitle.bg !== "rgb(204, 204, 255)" && NS.navTitle.color === NS.ink.bodyColor, `bg ${NS.navTitle.bg} color ${NS.navTitle.color}`);
  check("🔴 負向：day 螢幕 navbox 標題是 #ccf", S.navTitle.bg === "rgb(204, 204, 255)", S.navTitle.bg);
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
/* ⑧ 紅線：JS 不處理列印（靜態掃描；字串拼接避免自我命中，G-189 附帶二） */
try {
  const js = _r(new URL(`../bundles/${BUNDLE}/components/components.bundle.js`, import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const bad = [new RegExp("before" + "print"), new RegExp("after" + "print"), new RegExp("window\\.print\\s*\\("), new RegExp("matchMedia\\([^)]*pr" + "int"), new RegExp("\\.style\\.")].filter(re => re.test(js));
  console.log("⑧ 紅線");
  check("bundle.js 不處理列印、不寫 inline style", bad.length === 0, bad.join(" "));
} catch (e) { results.push({ name: "讀 bundle.js", ok: false, detail: e.message }); }

if (BUNDLE === "hard-copy") _w(new URL("../systems/hard-copy/claims.json", import.meta.url), JSON.stringify({ ...out, results, measuredAt: new Date().toISOString() }, null, 2));
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
