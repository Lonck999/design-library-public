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
    this.profile = `/tmp/dl-hcorigin-${Date.now()}`;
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
 * 2026-10-25 原站實測：en.wikipedia.org（MediaWiki Vector 2022）的 @media print
 * 真的把頁面換成「紙的排版」嗎？（print-adaptive 第 2 份 hard-copy）
 *
 * 🔴 為什麼要這支（G-7／G-121）：styles.css 只證明 @media print 裡**寫了**規則。
 *    同一頁 Emulation.setEmulatedMedia 量兩次（screen／print）；每條 print 主張配一條 screen 負向。
 *
 * 量（只量 #mw-content-text 內的正文，避免把頁首頁尾工具列混進來 —— G-193）：
 *   ① 排版換成紙：p 字級 pt、正文換襯線、標題換無襯線、p 左右對齊
 *   ② 連結：只有 a.external 印網址；內部 wiki 連結（/wiki/…）與註腳（#cite_note）不印
 *   ③ 出處：.printfooter screen 下 display:none、print 下出現且含 oldid（固定版本）
 *   ④ 紙上消失：navbox、hatnote、編輯連結、.noprint、註腳回連 ↑
 *   ⑤ 分頁：wikitable break-inside avoid、標題 break-after avoid、p orphans/widows 3
 *   ⑥ 墨水：wikitable 儲存格底色白、連結字色跟內文（不是藍）
 *
 * 用法：node scripts/_hc-origin-2026-10-25.mjs   輸出 captures/hard-copy/print-origin.json
 * ══════════════════════════════════════════════════════════════════════ */
import { writeFileSync } from "node:fs";
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? "✅" : "🔴"} ${name}`);
  if (detail) console.log(`       ${detail}`);
}
const note = (s) => console.log(`       ⚠ 觀察（不斷言）：${s}`);

const MEASURE = `(() => {
  const vis = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 0 && r.width > 0; };
  /* 🔴 偽元素「有沒有出現」要同時看 content 與 display（G-193） */
  const aft = (e) => { const cs = getComputedStyle(e, '::after'); return cs.display === 'none' ? 'none' : cs.content; };
  const root = document.querySelector('#mw-content-text > .mw-parser-output');
  const q = (s, r = root) => [...r.querySelectorAll(s)];
  const hasUrl = (c) => c && c !== 'none' && c !== 'normal' && /\\((https?:)?\\/\\//.test(c);
  /* 正文段落：直屬 parser-output 的 p，排除空段 */
  const ps = q(':scope > section > p, :scope > p').filter(p => vis(p) && p.textContent.trim().length > 40);
  const p0 = ps[0] ? getComputedStyle(ps[0]) : null;
  const h2 = q('h2')[0]; const h2cs = h2 ? getComputedStyle(h2) : null;
  const h3 = q('h3')[0]; const h3cs = h3 ? getComputedStyle(h3) : null;
  /* 只量「本身可見」的連結：在紙上被祖先藏掉的不算（G-193 摺疊那次的教訓） */
  const ext = q('a.external.text').filter(vis);
  const wiki = q('a[rel~="mw:WikiLink"]').filter(vis);   /* Parsoid 輸出：內部連結 href 是 ./X，不是 /wiki/X（第一版選錯 ⇒ n=0） */
  const cite = q('sup.reference a').filter(vis);
  const pf = document.querySelector('.printfooter');
  const tbl = q('table.wikitable');
  const td = q('table.wikitable td')[0];
  const link = ps.map(p => p.querySelector('a[rel~="mw:WikiLink"]')).find(Boolean);
  return {
    h3: h3cs && { fontSize: h3cs.fontSize, family: h3cs.fontFamily },
    p: p0 && { lineHeight: p0.lineHeight, fontSize: p0.fontSize, family: p0.fontFamily, align: p0.textAlign, orphans: p0.orphans, widows: p0.widows, color: p0.color },
    h2: h2cs && { fontSize: h2cs.fontSize, family: h2cs.fontFamily, breakAfter: h2cs.breakAfter },
    ext: { n: ext.length, withUrl: ext.filter(a => hasUrl(aft(a))).length, sample: ext.slice(0, 2).map(aft) },
    wiki: { n: wiki.length, withUrl: wiki.filter(a => hasUrl(aft(a))).length },
    cite: { n: cite.length, withUrl: cite.filter(a => hasUrl(aft(a))).length },
    proto: q('a.external.text[href^="//"]').length,
    /* a.external.free：連結文字本身就是網址 ⇒ 原站選擇器只寫 .text／.autonumber，刻意不含 .free（不重印一次） */
    free: (() => { const a = q('a.external.free').filter(vis); return { n: a.length, withUrl: a.filter(x => hasUrl(aft(x))).length }; })(),
    printfooter: pf ? { visible: vis(pf), text: pf.textContent.trim().slice(0, 160) } : null,
    hidden: Object.fromEntries(['.navbox', '.hatnote', '.mw-editsection', '.noprint', '.mw-cite-backlink', '.navbar'].map(s => { const a = q(s); return [s, { n: a.length, visible: a.filter(vis).length }]; })),
    nav: { n: document.querySelectorAll('nav').length, visible: [...document.querySelectorAll('nav')].filter(vis).length },
    tbl: tbl.map(t => getComputedStyle(t).breakInside),
    tdBg: td ? getComputedStyle(td).backgroundColor : null,
    thBg: q('table.wikitable th').slice(0, 1).map(e => getComputedStyle(e).backgroundColor)[0] || null,
    linkColor: link ? getComputedStyle(link).color : null,
    collapsed: q('.mw-collapsed').filter(e => !e.closest('.navbox')).length,
    footer: (() => { const f = document.getElementById('footer'); const l = document.getElementById('footer-info-lastmod'); return f ? { visible: vis(f), lastmodVisible: l ? vis(l) : null } : null; })(),
    docH: document.documentElement.scrollHeight,
  };
})()`;

const PAGES = {
  A: "https://en.wikipedia.org/wiki/ISO_216",
  B: "https://en.wikipedia.org/wiki/Paper_size",
};
const cdp = new CDP();
const out = { pages: {} };
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();
  for (const [k, url] of Object.entries(PAGES)) {
    await cdp.s("Emulation.setEmulatedMedia", { media: "" });
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Page.navigate", { url });
    await sleep(7000);
    const screen = await cdp.evaluate(MEASURE);
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: 673, height: 950, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(800);
    const print = await cdp.evaluate(MEASURE);
    out.pages[k] = { url, screen, print };
    console.log(`── ${k} ${url}`);
    console.log(JSON.stringify({ screen, print }).slice(0, 2200));
  }
  /* ⑦ 深色主題 × 紙：原站把 html.skin-theme-clientpref-night 的 token 覆寫整段包在 @media screen 裡。
   *    ⇒ 使用者開深色模式時印出來仍是淺色。在 A 頁把 class 換成 night 量三次：screen／print。 */
  {
    await cdp.s("Emulation.setEmulatedMedia", { media: "" });
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Page.navigate", { url: PAGES.A });
    await sleep(7000);
    const T = `(() => { const h = document.documentElement; h.classList.remove('skin-theme-clientpref-day','skin-theme-clientpref-os'); h.classList.add('skin-theme-clientpref-night');
      const p = document.querySelector('#mw-content-text p'); const cs = getComputedStyle(h);
      return { base: cs.getPropertyValue('--color-base').trim(), scheme: cs.colorScheme, bodyBg: getComputedStyle(document.body).backgroundColor, pColor: getComputedStyle(p).color, cls: [...h.classList].filter(c => c.startsWith('skin-theme')) }; })()`;
    const ns = await cdp.evaluate(T);
    await cdp.s("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(800);
    const np = await cdp.evaluate(T);
    out.night = { screen: ns, print: np };
    console.log("\n═══ ⑦ 深色主題 × 紙（A 頁，class 換成 skin-theme-clientpref-night）");
    check("🔴 負向：screen 下 night 真的生效（--color-base 變淺色字）", ns.base.toLowerCase() === "#eaecf0", `${ns.cls} --color-base ${ns.base} scheme ${ns.scheme} p ${ns.pColor}`);
    /* 🔴 第一版斷言「print 下 --color-base 回到 #202122」紅了：實測是**空字串** ——
     *    不只 night，連淺色 :root token 也包在 @media screen 裡。紙上整組 token 不存在，
     *    只剩各規則 var(--x, #字面值) 的 fallback 與 print 區塊裡寫死的 #000／#fff。 */
    check("print 下 night 不會上紙：color-scheme 不是 dark、正文純黑", np.scheme !== "dark" && np.pColor === "rgb(0, 0, 0)", `scheme ${np.scheme} p ${np.pColor}`);
    check("print 下 token 整組不存在（--color-base 空字串）——紙上靠 fallback 字面值", np.base === "", `--color-base "${np.base}"`);
    const D = `(() => { const cs = getComputedStyle(document.documentElement); return { base: cs.getPropertyValue('--color-base').trim(), prog: cs.getPropertyValue('--color-progressive').trim() }; })()`;
    await cdp.s("Page.navigate", { url: PAGES.A }); await sleep(6000);
    const dp = await cdp.evaluate(D);
    await cdp.s("Emulation.setEmulatedMedia", { media: "" }); await sleep(500);
    const ds = await cdp.evaluate(D);
    out.day = { screen: ds, print: dp };
    check("對照（日間模式）：screen 有 token、print 也是空字串", ds.base.toLowerCase() === "#202122" && dp.base === "", `screen "${ds.base}" / print "${dp.base}"`);
  }
  for (const k of ["A", "B"]) {
    const { screen: S, print: P } = out.pages[k];
    console.log(`\n═══ ${k}`);
    console.log("① 排版換成紙");
    check("🔴 負向：screen 下 p 不是 16px 襯線", !(S.p.fontSize === "16px" && /Libertine|Georgia/.test(S.p.family)), `${S.p.fontSize} ${S.p.family.slice(0, 40)}`);
    check("print 下 p 12pt（16px）襯線、左右對齊", P.p.fontSize === "16px" && /Libertine/.test(P.p.family) && P.p.align === "justify", `${P.p.fontSize} ${P.p.family.slice(0, 40)} ${P.p.align}`);
    /* 🔴 第一版斷言「h2 無襯線」紅了：原站 sans-serif 那條規則列的是 h3～h6，**沒有 h2**
     *    （h2 螢幕上本來就是 Linux Libertine，紙上不變）。是我讀規則時漏看，不是原站沒做好（G-193）。 */
    /* 🔴 第二版又錯：斷言「h3 換成無襯線」，但 h3 螢幕上本來就是 sans-serif。
     *    真正換的是**正文**（sans → Libertine），對比是因此才出現的 ⇒ 量「對比在不在」。 */
    check("🔴 負向：screen 下正文與 h3 同字族（沒有對比）", S.p.family === S.h3.family, `p ${S.p.family} / h3 ${S.h3.family}`);
    check("print 下正文襯線、h3 無襯線（紙上才有的對比）", /Libertine/.test(P.p.family) && /^sans-serif$/.test(P.h3.family), `p ${P.p.family.slice(0, 20)} / h3 ${P.h3.family}`);
    check("print 下 p 行高 16pt（≈21.33px）", Math.abs(parseFloat(P.p.lineHeight) - 21.333) < 0.1, `${S.p.lineHeight} → ${P.p.lineHeight}`);
    note(`h2 ${S.h2.fontSize} ${S.h2.family.slice(0, 20)} → ${P.h2.fontSize} ${P.h2.family.slice(0, 20)}（不換字族）`);
    console.log("② 連結：只有外部連結印網址");
    check("🔴 負向：screen 下外部連結不印網址", S.ext.withUrl === 0, `${S.ext.withUrl}/${S.ext.n}`);
    check("print 下外部連結全部印網址", P.ext.n >= 3 && P.ext.withUrl === P.ext.n, `${P.ext.withUrl}/${P.ext.n}  例 ${P.ext.sample[0]}`);
    check("print 下內部 wiki 連結一個都不印（同一份文件裡的參照）", P.wiki.n >= 10 && P.wiki.withUrl === 0, `${P.wiki.withUrl}/${P.wiki.n}`);
    if (P.free.n) check("print 下裸網址連結（a.external.free，文字就是網址）不重印", P.free.withUrl === 0, `${P.free.withUrl}/${P.free.n}`);
    else note("本頁 a.external.free 0 個，不斷言");
    check("print 下註腳上標不印網址", P.cite.withUrl === 0, `${P.cite.withUrl}/${P.cite.n}`);
    console.log("③ 出處");
    check("🔴 負向：screen 下 printfooter 不可見", S.printfooter && !S.printfooter.visible, JSON.stringify(S.printfooter?.visible));
    check("print 下 printfooter 可見且指向固定版本（oldid）", P.printfooter?.visible && /oldid=\d+/.test(P.printfooter.text), P.printfooter?.text);
    /* 核心 mediawiki.skinning 的 print 樣式替 #footer-info 排了版（#999 10pt、lastmod 12pt 粗體），
     * 但 Vector 2022 皮膚自己的 print 規則 `#footer { display:none !important }` 把整個頁尾藏掉 ——
     * 紙上的出處**只剩 .printfooter**。這條量的是「哪一層贏」，不是我讀規則的推論。 */
    check("Vector 2022 下頁尾（含最後編輯時間）紙上整個消失，出處只剩 printfooter", S.footer?.visible && P.footer && !P.footer.visible, `screen ${S.footer?.visible} → print ${P.footer?.visible}（lastmod ${P.footer?.lastmodVisible}）`);
    console.log("④ 紙上消失");
    for (const s of [".navbox", ".hatnote", ".mw-editsection", ".mw-cite-backlink"]) {
      if (S.hidden[s].n === 0) { note(`${s} 本頁 0 個，不斷言`); continue; }
      check(`${s}：screen 可見 ${S.hidden[s].visible} → print 0`, S.hidden[s].visible > 0 && P.hidden[s].visible === 0, `${S.hidden[s].visible}/${S.hidden[s].n} → ${P.hidden[s].visible}`);
    }
    check("print 下 <nav> 全部消失", P.nav.visible === 0, `${S.nav.visible} → ${P.nav.visible}`);
    console.log("⑤ 分頁");
    check("print 下 wikitable break-inside: avoid", P.tbl.length > 0 && P.tbl.every(v => v === "avoid"), P.tbl.join(","));
    check("🔴 負向：screen 下 wikitable 不是 avoid", S.tbl.every(v => v !== "avoid"), S.tbl.join(","));
    check("print 下 h2 break-after: avoid、p orphans/widows 3", P.h2.breakAfter === "avoid" && P.p.orphans === "3" && P.p.widows === "3", `${P.h2.breakAfter} ${P.p.orphans}/${P.p.widows}`);
    console.log("⑥ 墨水");
    check("print 下連結字色跟內文（不是藍）", P.linkColor === P.p.color, `${S.linkColor} → ${P.linkColor}（p ${P.p.color}）`);
    if (P.thBg) check("print 下表頭底色白", P.thBg === "rgb(255, 255, 255)", `${S.thBg} → ${P.thBg}`);
    note(`協定相對外部連結 ${P.proto} 個；正文內非 navbox 的 mw-collapsed ${P.collapsed} 個；文件高 ${S.docH} → ${P.docH}`);
  }
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
out.results = results;
out.measuredAt = new Date().toISOString();
writeFileSync(new URL("../captures/hard-copy/print-origin.json", import.meta.url), JSON.stringify(out, null, 2));
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
process.exit(pass === results.length ? 0 : 1);
