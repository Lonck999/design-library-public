#!/usr/bin/env node
/* _deco-live-2026-11-19.mjs — 新分類候選實測：底線「線型」（solid／dotted／dashed／wavy／double）在頁面上是不是有規則的語意通道。
 *
 * 承 _gap-2026-11-19.sh CG：`text-decoration 帶 wavy|dotted|dashed|double` bundle=2／capture=111（redhat 22、supabase 8、monocle 7…）。
 * capture 那 111 筆裡有不少是 normalize 的 `abbr[title]{underline dotted}` 與 Tailwind 工具類（.decoration-wavy）—— 只是宣告，
 * 頁面上不一定有元素用（G-203）⇒ 要量「可見元素的 computed text-decoration-style」。
 * 量：
 *   DEC     computed text-decoration-line 含 underline／overline／line-through、且自己有可見文字的元素數
 *   STY     依 text-decoration-style 分組的數量（solid／dotted／dashed／wavy／double）
 *   NONSOL  非 solid 的元素數；DISTINCT 頁面上同時出現幾種線型
 *   ROLE    非 solid 的元素 tag 分佈（a／abbr／span／button…）
 *   THK/OFF 其中 text-decoration-thickness 不是 auto／text-underline-offset 不是 auto 的數量
 *   HOVSTY  樣式表裡「:hover／:focus 規則改 text-decoration-style」的條數（狀態用線型表達）
 *   VAR     樣式表裡 text-decoration*／text-underline-offset 值含 var( 的條數
 * ⚠ 盲區：shadow DOM／iframe 不數（blocked 欄非零代表有跨網域樣式表讀不到）；只量 1280 寬當下 DOM；
 *   hover 才出現的線型只能從 HOVSTY 間接看。
 * 🔴 G-216：第一個 url 給 `--self-test` 會先跑一個「保證有」的 data: 頁（正向控制），報 0 就是工具壞了。
 * 用法：node scripts/_deco-live-2026-11-19.mjs [--self-test] <url> [url...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-deco-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--force-prefers-color-scheme=light'], { stdio: 'ignore' });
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

const SCAN = `(() => {
  let hov = 0, varN = 0, blocked = 0, walked = 0; const hovEx = [];
  const walk = rules => { for (const r of rules) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } }
      if (r.style) { walked++; const t = r.style.cssText; const sel = r.selectorText || '';
        const decs = t.match(/(text-decoration[\\w-]*|text-underline-offset)\\s*:\\s*[^;]+/g) || [];
        for (const d of decs) if (/var\\(/.test(d)) varN++;
        if (/:(hover|focus)/.test(sel) && decs.some(d => /(dotted|dashed|wavy|double|solid)/.test(d))) { hov++; if (hovEx.length < 5) hovEx.push(sel.slice(0, 50) + ' { ' + decs.join('; ').slice(0, 80)); }
      }
      if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  const hits = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (!/(underline|overline|line-through)/.test(cs.textDecorationLine)) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || cs.visibility === 'hidden') continue;
    hits.push({ tag: el.tagName.toLowerCase(), cls: (typeof el.className === 'string' ? el.className.split(/\\s+/)[0] : '').slice(0, 28),
      line: cs.textDecorationLine, sty: cs.textDecorationStyle, thk: cs.textDecorationThickness, off: cs.textUnderlineOffset,
      col: cs.textDecorationColor, txt: (el.textContent || '').trim().slice(0, 20) });
  }
  const sty = {}; for (const h of hits) sty[h.sty] = (sty[h.sty] || 0) + 1;
  const ns = hits.filter(h => h.sty !== 'solid');
  const role = {}; for (const h of ns) role[h.tag] = (role[h.tag] || 0) + 1;
  const thk = ns.filter(h => h.thk !== 'auto').length, off = ns.filter(h => h.off !== 'auto').length;
  const ex = []; const seen = new Set();
  for (const h of ns) { const k = h.tag + '.' + h.cls + h.sty; if (seen.has(k)) continue; seen.add(k); ex.push(h); if (ex.length >= 8) break; }
  return { title: document.title.slice(0, 50), dec: hits.length, sty, nonsol: ns.length, distinct: Object.keys(sty).length, role, thk, off, hov, varN, blocked, walked, hovEx, ex };
})()`;

const SELF = 'data:text/html,' + encodeURIComponent('<p><a href="#">solid</a> <abbr title="x">abbr</abbr> <a href="#" style="text-decoration:underline dashed 2px">dash</a> <span style="text-decoration:underline wavy red">wavy</span></p><style>a:hover{text-decoration-style:dotted}</style>');

await send('Page.enable'); await send('Runtime.enable');
let urls = process.argv.slice(2);
if (urls[0] === '--self-test') urls = [SELF, ...urls.slice(1)];
for (const url of urls) {
  try {
    await send('Page.navigate', { url });
    await sleep(url.startsWith('data:') ? 800 : 6000);
    await ev('window.scrollTo(0, document.body.scrollHeight/2)'); await sleep(800); await ev('window.scrollTo(0, 0)'); await sleep(400);
    const r = await ev(SCAN);
    if (!r || r.exceptionDetails || r.dec === undefined) { console.log(`✗ ${url.slice(0, 80)}  ${JSON.stringify(r).slice(0, 200)}`); continue; }
    console.log(`${url.startsWith('data:') ? '[self-test 預期 DEC=4 NONSOL=3 DISTINCT=4 HOVSTY=1]' : url}  "${r.title}"\n   DEC=${r.dec} NONSOL=${r.nonsol} DISTINCT=${r.distinct} STY=${JSON.stringify(r.sty)} ROLE=${JSON.stringify(r.role)} THK=${r.thk} OFF=${r.off} HOVSTY=${r.hov} VAR=${r.varN} walked=${r.walked} blocked=${r.blocked}`);
    for (const e of r.hovEx) console.log('   hov: ' + e);
    for (const h of r.ex) console.log(`   el: ${h.tag}.${h.cls} ${h.line} ${h.sty} thk=${h.thk} off=${h.off} col=${h.col} "${h.txt}"`);
  } catch (e) { console.log(`✗ ${url.slice(0, 80)}  ${e.message}`); }
}
process.exit(0);
