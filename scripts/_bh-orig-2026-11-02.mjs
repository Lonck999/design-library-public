#!/usr/bin/env node
/* 2026-11-02 bulkhead（infrequently.org）原站實測：衛生 ＋ G-7 樣本 ＋ containment 在線上做了什麼
 *
 * 🔴 為什麼需要這支：
 *   ① capture 報 buttons=3 / rawButtonHints=11 —— G-7 紅線，要停下來查是哪一型
 *   ② 本輪 cron 沒有視覺能力，G-7 第 3 條「看 viewport.png」改用 DOM 探測（標明不是目視）
 *   ③ 本維度的主張是「contain 宣告了邊界」—— 要量到「邊界真的改變了什麼」，
 *      不能只數 CSS 裡有幾個 contain（那只證明「被寫了」）
 *
 * 量什麼（全部是 computed ＋ 幾何，不是 regex）：
 *   A. 衛生：大面積 fixed/sticky、z≥1000、dialog/popover、可見 iframe、body overflow
 *   B. 按鈕：light DOM 匹配數 vs shadowRoot 內的 button 數（G-7 ibm 型）
 *   C. 線上帶 containment 的元素：tag/class、computed contain／content-visibility、數量
 *   D. 🔴 contain:content 的三個副作用（就是「邊界」本身）：
 *      D1 第一個子元素的 margin-top 不穿出 article（獨立格式化環境）
 *      D2 article 是 position:fixed／absolute 子孫的包含塊（layout containment）
 *      D3 paint containment：子孫畫出 article 外的部分被裁掉（焦點環＝最常見的受害者）
 *         —— 以「把 article 的 contain 拿掉前後，文字連結焦點環外緣是否超出 article 盒」量
 *
 * 用法：node scripts/_bh-orig-2026-11-02.mjs
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL_ = process.argv[2] || "https://api.example.com/";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9100 + (process.pid % 300);
const profile = mkdtempSync(join(tmpdir(), "_tmp-bh-orig-"));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });
let killed = false;
const reap = () => { if (!killed) { killed = true; try { chrome.kill("SIGKILL"); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} } };
process.on("exit", reap);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { reap(); process.exit(1); });
process.on("uncaughtException", (e) => { console.error("🔴 uncaught:", e?.stack || e); reap(); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error("🔴 unhandled:", e?.stack || e); reap(); process.exit(1); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); return (await r.json()).webSocketDebuggerUrl; }
    catch { await sleep(250); }
  }
  throw new Error("Chrome DevTools 沒起來");
}
const sock = new WebSocket(await wsUrl());
await new Promise((r, j) => { sock.onopen = r; sock.onerror = () => j(new Error("CDP WebSocket 連線失敗")); });
let id = 0; const pend = new Map();
sock.onmessage = (e) => { const m = JSON.parse(e.data.toString());
  if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
const cmd = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej });
  sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const { targetId } = await cmd("Target.createTarget", { url: "about:blank" });
const { sessionId } = await cmd("Target.attachToTarget", { targetId, flatten: true });
const S = (m, p) => cmd(m, p, sessionId);
await S("Runtime.enable"); await S("Log.enable"); await S("Page.enable");
await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
const ev = async (expr) => { const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };

const results = {};
for (const scheme of ["light", "dark"]) {
  await S("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
  await S("Page.navigate", { url: URL_ });
  await sleep(4500);
  await ev(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=900){scrollTo(0,y);await new Promise(r=>setTimeout(r,60));}scrollTo(0,0);await new Promise(r=>setTimeout(r,500));})()`);
  results[scheme] = await ev(`(() => {
    const vw = innerWidth, vh = innerHeight;
    const vis = (el) => { const s = getComputedStyle(el); if (s.display==='none'||s.visibility==='hidden'||+s.opacity===0) return false;
      const r = el.getBoundingClientRect(); return r.width>0 && r.height>0; };
    const cls = (el) => (el.className && el.className.baseVal !== undefined ? el.className.baseVal : (el.className||'')).toString().slice(0,40);
    /* A */
    const overlays=[], top=[], iframes=[];
    for (const el of document.querySelectorAll('*')) { if (!vis(el)) continue; const s=getComputedStyle(el); const r=el.getBoundingClientRect();
      if ((s.position==='fixed'||s.position==='sticky') && r.width*r.height > vw*vh*0.25) overlays.push(el.tagName.toLowerCase()+'.'+cls(el)+' '+s.position);
      if (+s.zIndex >= 1000) top.push(el.tagName.toLowerCase()+'.'+cls(el));
      if (el.tagName==='IFRAME') iframes.push((el.src||'').slice(0,60)); }
    let popovers=0; try { popovers=document.querySelectorAll(':popover-open').length; } catch {}
    /* B */
    const light = [...document.querySelectorAll('button, [role=button], input[type=submit]')];
    const hosts = [...document.querySelectorAll('*')].filter(e=>e.shadowRoot);
    const shadowBtns = hosts.flatMap(h => [...h.shadowRoot.querySelectorAll('button')].map(b => ({ host: h.tagName.toLowerCase(), part: b.getAttribute('part'), vis: (()=>{const r=b.getBoundingClientRect(); return r.width>0&&r.height>0;})() })));
    /* C */
    const cont = new Map();
    for (const el of document.querySelectorAll('*')) { const s=getComputedStyle(el);
      if (s.contain==='none' && (s.contentVisibility||'visible')==='visible') continue;
      const k = el.tagName.toLowerCase()+(cls(el)?'.'+cls(el).split(/\\s+/)[0]:'')+' | contain='+s.contain+' cv='+s.contentVisibility+(s.containIntrinsicSize!=='none'?' cis='+s.containIntrinsicSize:'');
      cont.set(k,(cont.get(k)||0)+1); }
    /* D */
    const arts = [...document.querySelectorAll('body > main > article')];
    const a0 = arts[0];
    const d = {};
    if (a0) {
      const ar = a0.getBoundingClientRect(); const fc = a0.firstElementChild; const fr = fc.getBoundingClientRect();
      d.article = { contain: getComputedStyle(a0).contain, w: Math.round(ar.width), firstChild: fc.tagName.toLowerCase(),
                    firstChildMarginTop: getComputedStyle(fc).marginTop, gapTopToChild: Math.round(fr.top - ar.top) };
      /* D3：文字連結焦點環外緣（outline-offset .2rem + outline .15rem + box-shadow spread .3rem）是否超出 article 左右緣 */
      const links = [...a0.querySelectorAll('p a, li a')].filter(vis);
      let over = 0, lefts = [];
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const ring = Math.max(0.2*rem + 0.15*rem, 0.3*rem);
      for (const l of links) for (const r of l.getClientRects()) {
        if (r.left - ring < ar.left - 0.5 || r.right + ring > ar.right + 0.5) { over++; lefts.push(Math.round(r.left - ar.left)); } }
      d.focusRing = { ringPx: +ring.toFixed(2), linksMeasured: links.length, ringsCrossingArticleEdge: over, sampleOffsets: lefts.slice(0,6) };
      /* D2：在 article 裡放一個 position:fixed 探針，看它相對誰定位 */
      const p = document.createElement('div'); p.style.cssText='position:fixed;top:0;left:0;width:4px;height:4px';
      a0.appendChild(p); const pr = p.getBoundingClientRect();
      d.fixedProbe = { probeTop: Math.round(pr.top), probeLeft: Math.round(pr.left), articleTop: Math.round(ar.top), articleLeft: Math.round(ar.left) };
      /* 🔴 第一版只拿掉 article 的 contain → 探針仍貼 article：父層 main 也是 contain:content，
         接手當包含塊（main 與 article 左上角同點）。判準錯不是原站錯 ⇒ 分兩步量。 */
      a0.style.contain='none'; const pr2 = p.getBoundingClientRect(); const fr2 = fc.getBoundingClientRect(); const ar2 = a0.getBoundingClientRect();
      const mr = a0.parentElement.getBoundingClientRect();
      d.fixedProbeWithoutArticleContain = { probeTop: Math.round(pr2.top), probeLeft: Math.round(pr2.left), mainTop: Math.round(mr.top), mainLeft: Math.round(mr.left) };
      d.gapTopToChildWithoutContain = Math.round(fr2.top - ar2.top);
      a0.parentElement.style.contain='none'; const pr3 = p.getBoundingClientRect();
      d.fixedProbeWithoutContain = { probeTop: Math.round(pr3.top), probeLeft: Math.round(pr3.left) };
      a0.parentElement.style.contain=''; a0.style.contain=''; p.remove();
    }
    const cs = getComputedStyle(document.body);
    return { title: document.title, docH: document.documentElement.scrollHeight, articles: arts.length,
             hygiene: { overlays, top, iframes, dialogs: document.querySelectorAll('dialog[open]').length, popovers, bodyOverflow: cs.overflow },
             buttons: { lightDom: light.length, lightVisible: light.filter(vis).length, shadowHosts: hosts.map(h=>h.tagName.toLowerCase()), shadowButtons: shadowBtns.length, shadowVisible: shadowBtns.filter(b=>b.vis).length, parts: [...new Set(shadowBtns.map(b=>b.part))] },
             containment: [...cont].sort((a,b)=>b[1]-a[1]), D: d,
             colors: { bg: cs.backgroundColor, ink: cs.color, a: getComputedStyle(document.querySelector('main a')||document.body).color } };
  })()`);
}
console.log(JSON.stringify(results, null, 1));

console.log("\n──── 斷言 ────");
const L = results.light, Dk = results.dark;
const A = [
  ["頁面真的載入", L.docH > 3000 && /Infrequently/.test(L.title)],
  ["無大面積遮罩（兩主題）", L.hygiene.overlays.length === 0 && Dk.hygiene.overlays.length === 0],
  ["無 dialog／popover／可見 iframe", !L.hygiene.dialogs && !L.hygiene.popovers && L.hygiene.iframes.length === 0],
  ["body 未鎖捲動", L.hygiene.bodyOverflow === "visible"],
  ["🔴 G-7 按鈕少的根因＝shadow DOM（shadowRoot 內 button > light DOM）", L.buttons.shadowButtons > L.buttons.lightDom],
  ["🔴 containment 線上生效 ≥ 5 種元素", L.containment.length >= 5],
  ["🔴 D1 contain:content 擋住第一子元素 margin 穿出（有 contain 時 gap>0）", L.D.article && L.D.article.gapTopToChild > 0],
  ["🔴 D2 article 是 fixed 子孫的包含塊（有 contain 時探針貼 article、拿掉後貼視窗）",
     L.D.fixedProbe && L.D.fixedProbe.probeTop === L.D.fixedProbe.articleTop && L.D.fixedProbeWithoutContain.probeTop === 0
     && L.D.fixedProbeWithoutArticleContain.probeTop === L.D.fixedProbeWithoutArticleContain.mainTop],
  ["兩主題真的不同（prefers-color-scheme）", L.colors.bg !== Dk.colors.bg],
];
let pass = 0; for (const [k, v] of A) { console.log(`  ${v ? "✅" : "🔴"} ${k}`); if (v) pass++; }
console.log(`\n  ${pass}/${A.length}`);
sock.close(); reap();
process.exit(pass === A.length ? 0 : 1);
