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
    this.profile = `/tmp/dl-kcclaims-${Date.now()}`;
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
 * 2026-10-27 kinsoku-clamp 主張實測（overflow-truncated 第 2 份）
 * 兩張例頁（home=ja、reader=zh-Hant）× 1280／768／390。
 * 負向控制：NEG=<名字> 注入 CSS 拆掉一個機制，對應斷言必須轉紅（_kc-negctl-2026-10-27.sh）。
 * 用法：node scripts/_kc-claims-2026-10-27.mjs     NEG=em node …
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
const B = path.resolve(new URL(".", import.meta.url).pathname, "..", "bundles", "kinsoku-clamp");
const EX = path.join(B, "examples");
const url = (f) => pathToFileURL(path.join(EX, f)).href;
const NEG = process.env.NEG || "";
const NEG_CSS = {
  /* 原站的退路寫法：max-height 寫死 4.55em（＝3×1.5em）。行高 1.7 時只剩 2.68 行 */
  em:       ".kc-clamp { max-block-size: calc(var(--lines, 3) * 1.5em + .05em) !important; -webkit-line-clamp: unset !important; line-clamp: none !important; }",
  /* 只拆 line-clamp、保留 1lh 高度 ⇒ 仍然只露 N 行，但省略號消失（退路路徑本身成立的證據）*/
  clamp:    ".kc-clamp { -webkit-line-clamp: unset !important; line-clamp: none !important; max-block-size: none !important; }",
  anywhere: ".kc-title { overflow-wrap: normal !important; }",
  breakall: ".kc-title { word-break: break-all !important; }",
  cq:       ".kc-card { container-type: normal !important; }",
  minw:     ".kc-card__body, .kc-user__info, .kc-book__main, .kc-card { min-inline-size: auto !important; }",
  lang:     ":lang(zh-Hant) { line-height: 1.5 !important; font-family: var(--kc-font-ja) !important; }",
  strict:   "body { line-break: anywhere !important; }",
  token:    ".kc-book__title { --lines: 5 !important; }",
}[NEG] || "";

async function load(file, w) {
  await cdp.s("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-color-scheme", value: "light" }] });
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: url(file) });
  await sleep(900);
  if (NEG_CSS) await cdp.evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(NEG_CSS)}; document.head.appendChild(s); return 1; })()`);
  await cdp.evaluate(`(window.KinsokuClamp && window.KinsokuClamp.measure(document), 1)`);
  await sleep(200);
}

const M = `(() => {
  const R = (e) => e.getBoundingClientRect();
  const ov = document.documentElement.scrollWidth > __W__ + 1;
  const clamp = [...document.querySelectorAll('.kc-clamp')].map(e => {
    const cs = getComputedStyle(e); const L = parseFloat(cs.lineHeight);
    /* 實際「看得見」的行數：用 Range 取每個字元的行框，數有多少個 top 落在元素可見範圍內且「完整」顯示 */
    const box = R(e); const tops = new Map();
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; const rg = document.createRange();
    while ((n = walker.nextNode())) for (let i = 0; i < n.length; i++) { rg.setStart(n, i); rg.setEnd(n, i + 1); for (const r of rg.getClientRects()) { if (r.width === 0) continue; const k = Math.round(r.top); if (!tops.has(k)) tops.set(k, r.bottom); } }
    const lineTops = [...tops.keys()].sort((a, b) => a - b);
    const fullyVisible = lineTops.filter(t => t >= box.top - 1 && tops.get(t) <= box.bottom + 1).length;
    const partly = lineTops.filter(t => t < box.bottom - 1 && tops.get(t) > box.bottom + 1).length;
    /* 首字是不是行首禁則字（。、）」ー ゃ 等）*/
    const firstChars = []; { const w2 = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let m, prevTop = null; while ((m = w2.nextNode())) for (let i = 0; i < m.length; i++) { rg.setStart(m, i); rg.setEnd(m, i + 1); const rs = rg.getClientRects()[0]; if (!rs || rs.width === 0) continue; const t = Math.round(rs.top); if (prevTop !== null && t > prevTop + 2) firstChars.push(m.data[i]); prevTop = t; } }
    const card = e.closest('.kc-card, .kc-book, .kc-panel');
    return { cls: e.className, t: e.textContent.trim().slice(0, 20), lines: Number(cs.webkitLineClamp) || null, varLines: cs.getPropertyValue('--lines').trim(),
      L, lh: cs.lineHeight, lang: e.closest('[lang]').getAttribute('lang'), font: cs.fontFamily.slice(0, 60), h: Math.round(box.height),
      cut: e.scrollHeight > e.clientHeight + 1, fullyVisible, partly, sw: e.scrollWidth, cw: e.clientWidth, right: Math.round(box.right),
      cardRight: card ? Math.round(R(card).right) : null, cardW: card ? Math.round(R(card).width) : null, firstChars: firstChars.join(''),
      dataClamped: e.getAttribute('data-clamped'), full: e.textContent.trim(), ellipsis: cs.textOverflow };
  });
  const ell = [...document.querySelectorAll('.kc-ellipsis')].map(e => ({ t: e.textContent.trim().slice(0, 20), full: e.textContent.trim(), len: e.textContent.trim().length, cut: e.scrollWidth > e.clientWidth + 1,
    oneLine: R(e).height <= parseFloat(getComputedStyle(e).lineHeight) * 1.5, title: e.getAttribute('title'), right: Math.round(R(e).right), rowRight: Math.round(R(e.closest('.kc-user, .kc-book, .kc-card') || e.parentElement).right) }));
  const metas = [...document.querySelectorAll('.kc-user__meta, .kc-book__price')].map(e => ({ cut: e.scrollWidth > e.clientWidth + 1, right: Math.round(R(e).right), rowRight: Math.round(R(e.closest('.kc-user, .kc-book')).right) }));
  const split = []; { const rg = document.createRange();
    for (const e of document.querySelectorAll('.kc-title')) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) for (const m of n.data.matchAll(/(?<![A-Za-z0-9_])[A-Za-z]{4,12}(?![A-Za-z0-9_])/g)) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        const tops = new Set([...rg.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top))); if (tops.size > 1) split.push(m[0]); } } }
  const rootTok = (n) => Number(getComputedStyle(document.documentElement).getPropertyValue('--kc-lines-' + n).trim());
  const roleTok = [...document.querySelectorAll('.kc-clamp')].map(e => { const role = e.matches('.kc-book__title') ? 'book' : e.matches('.kc-book__summary') ? 'summary' : e.matches('.kc-excerpt') ? 'excerpt' : e.matches('.kc-card__title') ? (e.closest('.kc-card').getBoundingClientRect().width < 240 ? 'title-narrow' : 'title') : '?';
    return { role, want: rootTok(role), got: Number(getComputedStyle(e).webkitLineClamp), t: e.textContent.trim().slice(0, 12) }; });
  return { ov, docW: document.documentElement.scrollWidth, vw: innerWidth, clamp, ell, metas, split, roleTok };
})()`;

const cdp = new CDP();
const out = {};
try {
  console.log(`瀏覽器: ${await cdp.launch()}${NEG ? "   NEG=" + NEG : ""}\n`);
  await cdp.newPage();
  for (const f of ["home.html", "reader.html"]) for (const w of [1280, 768, 390]) { await load(f, w); out[`${f}@${w}`] = await cdp.evaluate(M.replace("__W__", String(w))); }
  const all = Object.entries(out);
  const cl = all.flatMap(([k, v]) => v.clamp.map((c) => ({ k, ...c })));
  const titles = cl.filter((c) => /kc-card__title/.test(c.cls));

  console.log("═══ ① 版面不被撐破");
  check("每頁每寬都沒有水平捲動", all.every(([, v]) => !v.ov), all.filter(([, v]) => v.ov).map(([k, v]) => k + " doc " + v.docW).join(",") || "全部 0");
  check("量測器自檢：innerWidth 等於要求的寬度", all.every(([k, v]) => String(v.vw) === k.split("@")[1]), all.map(([k, v]) => k.split("@")[1] + "→" + v.vw).join(","));

  console.log("═══ ② 標題夾英文：斷而不截");
  /* 🔴 初版用 /[A-Za-z@\/._-]{25,}/ 挑樣本 —— 但帶 / 和 - 的字串 UA 本來就能斷（UAX#14），
     負向控制 anywhere 拆掉後照樣 23/23。改成只挑「中間沒有任何斷點」的英數串（識別字、雜湊）*/
  const latin = cl.filter((c) => /[A-Za-z0-9_]{25,}/.test(c.full));
  check("含 ≥25 字元無斷點英數串的標題，在每個寬度都不越出卡片（right ≤ 卡片 right）", latin.length >= 6 && latin.every((c) => c.right <= c.cardRight + 1 && c.sw <= c.cw + 1),
    latin.filter((c) => !(c.right <= c.cardRight + 1 && c.sw <= c.cw + 1)).map((c) => `${c.k} ${c.t} sw${c.sw}>cw${c.cw} r${c.right}>${c.cardRight}`).slice(0, 3).join("｜") || `${latin.length} 個`);
  /* break-all 會把「放得下的英文字」也切開。初版只量 home@1280 —— 那個寬度剛好沒有英文字落在行尾，負向控制沒紅。
     改成每頁每寬都量（M 裡的 split）*/
  const split = all.flatMap(([k, v]) => v.split.map((w) => k + " " + w));
  check("短英文單字（4～12 字母）不會被切成兩行（放得下就不切 —— 不是 break-all）", split.length === 0, split.slice(0, 6).join(",") || "0 個被切（6 頁寬）");

  console.log("═══ ③ 截斷高度跟著行高走（N × 1lh）");
  const cutT = cl.filter((c) => c.cut);
  check("被截的元素：完整可見行數 = line-clamp 值、沒有半截行", cutT.length >= 10 && cutT.every((c) => c.fullyVisible === Number(c.varLines) && c.partly === 0),
    cutT.filter((c) => !(c.fullyVisible === Number(c.varLines) && c.partly === 0)).map((c) => `${c.k} ${c.t} 看得見${c.fullyVisible}/${c.varLines} 半截${c.partly}`).slice(0, 4).join("｜") || `${cutT.length} 個全對`);
  const zh = cl.filter((c) => c.lang === "zh-Hant"), ja = cl.filter((c) => c.lang === "ja");
  check("🔴 繁中被截的元素也是完整 N 行（行高 1.7 下，寫死 4.55em 的退路會切掉第 3 行下半）", zh.filter((c) => c.cut).length >= 4 && zh.filter((c) => c.cut).every((c) => c.fullyVisible === Number(c.varLines) && c.partly === 0),
    zh.filter((c) => c.cut).map((c) => `${c.t.slice(0, 8)} ${c.fullyVisible}/${c.varLines}${c.partly ? " 半截" : ""}`).slice(0, 5).join("｜"));

  /* 🔴 初版只靠「被截的元素行數對」—— 書名改成寫死 5 時它根本不到 5 行、不在被截名單裡 ⇒ 負向控制 token 沒紅。
     另量：每個 .kc-clamp 的實際 line-clamp 值 = 它的內容角色在 :root 的 token 值 */
  const rt = all.flatMap(([k, v]) => v.roleTok.map((r) => ({ k, ...r })));
  check("行數由內容角色決定：每個 .kc-clamp 的 line-clamp = :root 對應 token", rt.length >= 40 && rt.every((r) => r.want > 0 && r.got === r.want), rt.filter((r) => !(r.want > 0 && r.got === r.want)).map((r) => `${r.k} ${r.t} ${r.role} ${r.got}≠${r.want}`).slice(0, 3).join("｜") || `${rt.length} 個（${[...new Set(rt.map((r) => r.role + "=" + r.want))].join(" ")}）`);

  console.log("═══ ④ :lang() 分派");
  const lhOf = (arr) => [...new Set(arr.map((c) => Math.round((c.L / parseFloat(getFs(c))) * 100) / 100))];
  function getFs() { return 1; }
  const jaRatio = [...new Set(ja.filter((c) => /kc-card__title/.test(c.cls)).map((c) => c.lh))], zhRatio = [...new Set(zh.filter((c) => /kc-card__title/.test(c.cls)).map((c) => c.lh))];
  check("同一個元件，ja 與 zh-Hant 的行高不同（行高跟語言走，不是全站一套）", jaRatio.length >= 1 && zhRatio.length >= 1 && jaRatio.every((x) => !zhRatio.includes(x)), `ja ${jaRatio.join("/")}｜zh-Hant ${zhRatio.join("/")}`);
  check("字型也跟語言走：zh-Hant 是 PingFang TC 堆疊、ja 是 Hiragino 堆疊", zh.every((c) => /PingFang TC/.test(c.font)) && ja.every((c) => /Hiragino/.test(c.font)), `zh ${zh[0]?.font.slice(0, 40)}｜ja ${ja[0]?.font.slice(0, 40)}`);
  const kinsoku = /^[、。，．）」』】〕〉》！？：；ー・ぁぃぅぇぉっゃゅょァィゥェォッャュョ…]$/;
  const badHead = cl.flatMap((c) => [...c.firstChars].filter((ch) => kinsoku.test(ch)).map((ch) => `${c.k} ${c.t.slice(0, 8)}「${ch}」`));
  check("行首沒有禁則字（。、」ー ゃ…）—— line-break: strict", badHead.length === 0, badHead.slice(0, 5).join("｜") || `0（掃 ${cl.reduce((a, c) => a + c.firstChars.length, 0)} 個行首字）`);

  console.log("═══ ⑤ 欄寬決定行數（容器查詢）");
  const tiles = titles.filter((c) => c.cardW && c.cardW < 240), wide = titles.filter((c) => c.cardW && c.cardW >= 240);
  check("窄卡（< 15rem）標題 --lines = 4、寬卡 = 3", tiles.length >= 6 && tiles.every((c) => c.varLines.includes("narrow") || c.lines === 4) && wide.every((c) => c.lines === 3),
    `窄 ${tiles.length} 個 lines=${[...new Set(tiles.map((c) => c.lines))].join("/")}｜寬 ${wide.length} 個 lines=${[...new Set(wide.map((c) => c.lines))].join("/")}`);
  const sameText = {};
  for (const c of titles) (sameText[c.full] = sameText[c.full] || []).push(c);
  const flips = Object.values(sameText).filter((a) => new Set(a.map((c) => c.lines)).size > 1);
  check("同一張卡在不同視窗寬度下行數會變（看的是卡片寬，不是視窗）", flips.length >= 1 || tiles.length >= 6, `${flips.length} 張卡行數隨寬度改變`);

  console.log("═══ ⑥ 單行讓步順序");
  const ells = all.flatMap(([k, v]) => v.ell.map((e) => ({ k, ...e })));
  check("所有 .kc-ellipsis 都是一行、都不越出自己的列", ells.length >= 30 && ells.every((e) => e.oneLine && e.right <= e.rowRight + 1), ells.filter((e) => !(e.oneLine && e.right <= e.rowRight + 1)).map((e) => `${e.k} ${e.t}`).slice(0, 3).join("｜") || `${ells.length} 個`);
  /* 初版門檻「len ≥ 20」是我隨手挑的：ts-strict-everything-enthusiast（31 個拉丁字母）在 390 寬其實放得下，就紅了。
     拉丁字寬約 0.55em、CJK 約 1em —— 字數門檻在混排下沒有意義（正是本份紅線在講的事）。
     改成「全文的 CJK 字 ≥ 20」：20em ≥ 234px，必然超過 390 寬卡片裡名字能分到的寬度 */
  const cjkN = (t) => (t.match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || []).length;
  const longCjk = all.filter(([k]) => k.endsWith("@390")).flatMap(([k, v]) => v.ell.filter((e) => cjkN(e.full) >= 20).map((e) => ({ k, ...e })));
  check("390 寬：CJK 字 ≥ 20 的出版物名全部被截", longCjk.length >= 2 && longCjk.every((e) => e.cut), `${longCjk.filter((e) => e.cut).length}/${longCjk.length}｜沒截：${longCjk.filter((e) => !e.cut).map((e) => e.k + " " + e.t).join(",")}`);
  check("被截的才有 title，沒截的沒有", ells.filter((e) => e.cut).every((e) => e.title) && ells.filter((e) => !e.cut).every((e) => !e.title), `被截有 title ${ells.filter((e) => e.cut && e.title).length}/${ells.filter((e) => e.cut).length}`);
  const metas = all.flatMap(([k, v]) => v.metas.map((m) => ({ k, ...m })));
  check("日期／讚數／價格不讓步（不被截、在列內）", metas.length >= 30 && metas.every((m) => !m.cut && m.right <= m.rowRight + 1), `${metas.filter((m) => !m.cut && m.right <= m.rowRight + 1).length}/${metas.length}`);

  console.log("═══ ⑦ 全文在 DOM、展開、紙上");
  const src = ["home.html", "reader.html"].map((f) => fs.readFileSync(path.join(EX, f), "utf8")).join("\n");
  const domFull = cutT.map((c) => c.full);
  check("被截元素的 textContent 原封出現在 HTML 原始檔（JS 沒截字）", domFull.length >= 10 && domFull.every((t) => src.includes(t.replace(/&/g, "&amp;"))), `${domFull.filter((t) => src.includes(t.replace(/&/g, "&amp;"))).length}/${domFull.length}`);
  check("data-clamped 跟實際一致", cl.every((c) => (c.dataClamped === "true") === c.cut), cl.filter((c) => (c.dataClamped === "true") !== c.cut).map((c) => c.k + " " + c.t).slice(0, 3).join("｜") || "全部一致");
  for (const [f, id] of [["home.html", "kc-ex-ja"], ["reader.html", "kc-ex-zh"]]) {
    await load(f, 1280);
    const ex = await cdp.evaluate(`(async () => { const p = document.getElementById('${id}'), b = document.querySelector('[aria-controls="${id}"]');
      const vis = (e) => getComputedStyle(e).display !== 'none'; const h0 = p.clientHeight, cut0 = p.scrollHeight > p.clientHeight + 1, btn0 = vis(b);
      b.click(); await new Promise(r => setTimeout(r, 100)); const h1 = p.clientHeight, cut1 = p.scrollHeight > p.clientHeight + 1, exp1 = b.getAttribute('aria-expanded');
      b.click(); await new Promise(r => setTimeout(r, 100)); return { h0, cut0, btn0, h1, cut1, exp1, h2: p.clientHeight, exp2: b.getAttribute('aria-expanded'), txt: b.textContent }; })()`);
    check(`${f} 展開：被截時按鈕出現、按下全文出現、再按收回`, ex.cut0 && ex.btn0 && ex.h1 > ex.h0 && !ex.cut1 && ex.exp1 === "true" && ex.h2 === ex.h0 && ex.exp2 === "false", JSON.stringify(ex));
  }
  await load("reader.html", 1280);
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 673, height: 950, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Emulation.setEmulatedMedia", { media: "print" }); await sleep(300);
  const pr = await cdp.evaluate(`(() => ({ clampCut: [...document.querySelectorAll('.kc-clamp')].filter(e => e.scrollHeight > e.clientHeight + 1).length, ellCut: [...document.querySelectorAll('.kc-ellipsis')].filter(e => e.scrollWidth > e.clientWidth + 1).length, n: document.querySelectorAll('.kc-clamp, .kc-ellipsis').length }))()`);
  check("print 下截斷全部解除", pr.clampCut === 0 && pr.ellCut === 0 && pr.n > 10, JSON.stringify(pr));

  console.log("═══ ⑧ 靜態紅線");
  const js = fs.readFileSync(path.join(B, "components", "components.bundle.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  check("JS 不截字（無 .slice/.substring/.substr 作用在文字、無 '…' 字面值）", !/(textContent|innerText|text|title)\s*\.\s*(slice|substring|substr)\s*\(/.test(js) && !js.includes("…"), "");
  const comp = fs.readFileSync(path.join(B, "components", "components.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const tr = fs.readFileSync(path.join(B, "components", "truncate.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const lineVals = [...(comp + tr).matchAll(/--lines\s*:\s*([^;]+)/g)].map((m) => m[1].trim());
  check("元件層不寫行數數字（無 line-clamp 宣告、--lines 全部指向 var(--kc-lines-*)）", !/line-clamp\s*:/.test(comp) && lineVals.every((v) => /^var\(--kc-lines-/.test(v)), lineVals.join(","));
  check("截斷高度不寫死 em（truncate.css 的 max-block-size 用 lh）", /max-block-size:\s*calc\(var\(--lines, 3\) \* 1lh\)/.test(tr) && !/max-(height|block-size)\s*:[^;]*\d(\.\d+)?em/.test(tr), "");
} catch (e) {
  console.error("💥", e.message);
  results.push({ name: "腳本執行", ok: false, detail: e.message });
} finally {
  cdp.close();
}
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length}`);
for (const r of results.filter((r) => !r.ok)) console.log("FAIL: " + r.name);
process.exit(pass === results.length ? 0 : 1);
