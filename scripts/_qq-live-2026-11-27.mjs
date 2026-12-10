#!/usr/bin/env node
/* _qq-live-2026-11-27.mjs — 新分類候選「版面依兄弟數量分支」選站：真瀏覽器量頁面上的數量查詢（G-203：CSS 文字裡有 ≠ 頁面上有）
 *
 * 承 _gap-2026-11-27.sh：`:nth-last-child(` b=0／c=172、`:nth-last-child(n+K)` b=0／c=26、`:first-child:nth-last-child(` b=0／c=20、
 *   `:only-child` b=2／c=292（多站）。
 *
 * 一條規則算「數量查詢」(QQ)：selector 含 :only-child／:only-of-type／:nth-last-child(…)／:nth-last-of-type(…)／
 *   或 :has( 裡面含 :nth-child／:nth-last-child（父層看子數）。
 * 量（1280×900，light）：
 *   RULES    樣式表裡 QQ 規則數（含 @media／@supports／@layer 巢狀；CSS nesting 的 & 規則計入但不量 SITES）
 *   SITES    其中 selector 在本頁選得到「可見元素」的規則數
 *   DISC     🔴 主指標：把 QQ 偽類拿掉後的「基底選擇器」選得到更多可見元素 ⇒ 這條規則在本頁真的在「依數量挑人」
 *            （同一種元件，有的被選、有的沒被選 —— 數量不同才會分岔）
 *   LAYOUT   SITES 規則裡宣告了版面屬性（flex-basis／grid-*／width／inline-size／display／flex-direction／font-size／aspect-ratio／columns）的條數
 *   RESET    SITES 規則裡只有 margin／padding／border 的條數（＝「單一子項去外距」，不是本維度的主角）
 *   UTIL     selector 含反斜線轉義（utility 產生器，BACKLOG 10-19 假陽性①）
 *   COMP     SITES 規則的「元件名」（selector 第一個 class）相異數 —— 分佈在幾個元件上（G-20：單一元件＝試用）
 * 🔴 --self-test：data: 頁兩組（同一個 .row 元件 3 個子 vs 5 個子、規則 :nth-last-child(n+4) ⇒ DISC=1 LAYOUT=1；只有 :last-child ⇒ RULES=0）
 * ⚠ 盲區：跨網域樣式表讀不到（blocked）；shadow DOM 不數；JS 數子項加 class 的看不到（那正是本維度要取代的做法，量不到是預期）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-qq-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {}
    await sleep(300);
  }
  throw new Error('no chrome');
}
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const SCAN = String.raw`(() => {
  const QQ = /:only-(child|of-type)|:nth-last-(child|of-type)\(|:has\([^{]*:nth-(last-)?(child|of-type)\(/;
  const LAYOUTP = /^(flex-basis|flex-grow|flex-direction|flex-wrap|grid-template-columns|grid-template-rows|grid-template-areas|grid-column|grid-row|grid-area|width|max-width|min-width|inline-size|max-inline-size|display|font-size|aspect-ratio|columns|column-count|order|height|block-size)$/;
  const RESETP = /^(margin|padding|border)/;
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  // 拿掉 QQ 偽類 ⇒ 基底選擇器：一律換成 :is(*)（直接刪會留下 「.row>」 這種懸空組合子 ⇒ querySelectorAll 擲例外 ⇒ DISC 恆 0，self-test 第一輪抓到）
  const strip = sel => {
    let s = sel;
    s = s.replace(/:not\(\s*(:only-(child|of-type)|:nth-last-(child|of-type)\([^()]*\))\s*\)/g, ':is(*)');
    s = s.replace(/:only-(child|of-type)/g, ':is(*)').replace(/:nth-last-(child|of-type)\([^()]*\)/g, ':is(*)');
    let out = '', i = 0;
    while (i < s.length) {
      if (s.startsWith(':has(', i)) {
        let d = 0, j = i + 4; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') { d--; if (!d) break; } }
        const inner = s.slice(i, j + 1);
        if (/:nth-(last-)?(child|of-type)\(/.test(inner)) { out += ':is(*)'; i = j + 1; continue; }
        out += inner; i = j + 1; continue;
      }
      out += s[i++];
    }
    return out.replace(/:first-(child|of-type)(?=[^,]*~)/g, ':is(*)').trim();
  };
  let blocked = 0, nested = 0; const rules = [];
  const walk = rs => { for (const r of rs) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } continue; }
      if (r.selectorText && r.style && QQ.test(r.selectorText)) {
        if (r.selectorText.includes('&')) nested++;
        else rules.push({ sel: r.selectorText, props: [...r.style].filter(p => !p.startsWith('--')) });
      }
      if (r.cssRules) { try { walk(r.cssRules); } catch {} }
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  const out = []; const comps = new Set(); let sites = 0, disc = 0, layout = 0, reset = 0, util = 0; const ex = [], exDisc = [];
  for (const r of rules) {
    if (r.sel.includes('\\')) util++;
    let els = []; try { els = [...document.querySelectorAll(r.sel)].filter(vis); } catch {}
    if (!els.length) continue;
    sites++;
    const c = (r.sel.match(/\.(-?[_a-zA-Z][\w-]*)/) || [])[1] || r.sel.split(/[\s>~+]/)[0];
    comps.add(c.replace(/(__|--).*/, ''));
    const lay = r.props.some(p => LAYOUTP.test(p)); if (lay) layout++;
    if (r.props.length && r.props.every(p => RESETP.test(p))) reset++;
    let base = [], b = strip(r.sel);
    try { if (b && b !== r.sel) base = [...document.querySelectorAll(b)].filter(vis); } catch {}
    const isDisc = base.length > els.length;
    if (isDisc) { disc++; if (exDisc.length < 5) exDisc.push(r.sel.slice(0, 90) + ' {' + r.props.slice(0, 4).join(',') + '} ' + els.length + '/' + base.length); }
    else if (ex.length < 3) ex.push(r.sel.slice(0, 80) + ' {' + r.props.slice(0, 3).join(',') + '}');
  }
  return { dump: rules.slice(0, 80).map(r => r.sel.slice(0, 160) + " {" + r.props.join(",").slice(0, 120) + "}"), rules: rules.length, nested, sites, disc, layout, reset, util, comp: comps.size, comps: [...comps].slice(0, 10), blocked, ex, exDisc };
})()`;

async function run(url) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(url.startsWith('data:') ? 800 : +(process.env.WAIT || 7000));
  const r = await ev(SCAN);
  if (!r || r.rules === undefined) return { err: String(JSON.stringify(r)).slice(0, 200) };
  return r;
}

const SELF = [
  ['self:qq', 'data:text/html,' + encodeURIComponent(`<style>.row{display:flex}.row>:nth-last-child(n+4),.row>:nth-last-child(n+4)~*{flex-basis:100%}</style><body><div class=row><i>a</i><i>b</i><i>c</i></div><div class=row><i>a</i><i>b</i><i>c</i><i>d</i><i>e</i></div>`), { rules: 1, sites: 1, disc: 1, layout: 1 }],
  ['self:none', 'data:text/html,' + encodeURIComponent(`<style>.row>:last-child{margin:0}</style><body><div class=row><i>a</i><i>b</i></div>`), { rules: 0 }],
];
const args = process.argv.slice(2);
const urls = args.includes('--self-test') ? SELF : args.map(u => [u, u, null]);
let bad = 0;
for (const [label, url, exp] of urls) {
  let r; try { r = await Promise.race([run(url), sleep(40000).then(() => ({ err: 'timeout 40s' }))]); } catch (e) { console.log(`✗ ${label} ${e.message}`); if (exp) bad++; continue; }
  if (r.err) { console.log(`✗ ${label} ${r.err}`); if (exp) bad++; continue; }
  let mark = '';
  if (exp) { const ok = Object.entries(exp).every(([k, v]) => r[k] === v); mark = ok ? '✓ ' : '✗ '; if (!ok) bad++; }
  console.log(`${mark}${label.slice(0, 44).padEnd(44)} RULES=${r.rules} SITES=${r.sites} DISC=${r.disc} LAYOUT=${r.layout} RESET=${r.reset} UTIL=${r.util} COMP=${r.comp} nested=${r.nested} blocked=${r.blocked}`);
  if (r.exDisc.length) console.log(`     disc: ${r.exDisc.join(' ｜ ')}`);
  if (process.env.V && r.ex.length) console.log(`     ex: ${r.ex.join(' ｜ ')}`);
  if (process.env.V && r.comps.length) console.log(`     comps: ${r.comps.join(' ')}`);
  if (process.env.DUMP) r.dump.forEach(d => console.log("     · " + d));
}
kill();
process.exit(bad ? 1 : 0);
