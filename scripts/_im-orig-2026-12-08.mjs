#!/usr/bin/env node
/* _im-orig-2026-12-08.mjs — ia.net（iA）原站清單記號 computed：寫 marker-glyphed 第 1 份 bundle 的逐字依據
 *
 * 承 _mg-curl-2026-12-08.sh（文字層）：ia.net 樣式表 `ul{list-style:"– ";padding:0}`、`ul{margin:var(--space-paragraph) 0 … 1.1em}`、
 *   `.card ul,.card li{list-style-type:none}`＋`.card ul>li a::after{content:" ›"}`、
 *   `.footnotes ol{list-style-type:none}`＋`.footnotes ol>li::before{content:counter(customlistcounter);float:left;margin-left:-1.25em;width:1.25em;font-weight:bold}`
 *   —— 文字層只證明規則存在，誰贏、懸掛多少、記號色是什麼要量（G-233：寫出每一項量什麼）
 *
 * 量（https://api.example.com/topics/charts-and-tables；1280×900 與 390×844；light／dark 兩種 prefers-color-scheme）：
 *   A  所有可見 <li>：依（父清單 tag、computed list-style-type、position、::marker color／font-weight／font-size、所在區塊）分組計數
 *   B  懸掛：正文 ul（article 內、非 .card、非 nav）每一個 —— ul 左緣、第一個 li 內容左緣、同容器第一個 <p> 左緣、ul 的 margin/padding-left、
 *      字級；「記號字串」用同字型同字級的 span 量寬度（::marker 拿不到 rect）
 *   C  .card 清單：list-style-type、a::after content／color
 *   D  .footnotes：ol list-style-type、li::before content／float／margin-left／width／font-weight／font-variant-numeric
 *   E  無障礙：article 第一個正文 ul、第一個 .card ul、.footnotes ol 的 AX role（Chrome；⚠ Safari 的 list-style:none 丟語意這裡量不到）
 *   F  forced-colors：正文 li::marker color、li color（computed —— KNOWN-ISSUES 12-07 WATCH：forced-colors 下 computed 不可信，只當參考）
 *   G  遮罩：視窗內 position fixed／sticky 且面積 > 5% 的元素（modal／cookie／聊天）
 * ⚠ 盲區：只量主文件、不進 shadow DOM；hover 不量；Safari 行為不量
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL = 'https://api.example.com/topics/charts-and-tables';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-im-'));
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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { ERR: JSON.stringify(r.result.exceptionDetails).slice(0, 400) }; return r.result?.result?.value; };

const MEASURE = String.raw`(() => {
  const vis = e => e.checkVisibility();
  const zone = e => e.closest('.footnotes') ? 'footnotes' : e.closest('.card') ? 'card' : e.closest('nav, header') ? 'nav' : e.closest('footer') ? 'footer' : e.closest('article, main') ? 'article' : 'other';
  const A = {};
  const lis = [...document.querySelectorAll('li')].filter(vis);
  for (const li of lis) {
    const c = getComputedStyle(li), m = getComputedStyle(li, '::marker');
    const k = [li.parentElement.tagName.toLowerCase(), zone(li), JSON.stringify(c.listStyleType), c.listStylePosition, 'mk:' + m.color, m.fontWeight, m.fontSize, 'li:' + c.color].join(' | ');
    A[k] = (A[k] || 0) + 1;
  }
  const B = [];
  for (const ul of [...document.querySelectorAll('ul')].filter(u => vis(u) && zone(u) === 'article')) {
    const cs = getComputedStyle(ul), li = ul.querySelector(':scope > li'); if (!li) continue;
    const r = document.createRange(); r.selectNodeContents(li); const lr = [...r.getClientRects()][0];
    let p = ul.previousElementSibling; while (p && p.tagName !== 'P') p = p.previousElementSibling;
    if (!p) p = ul.parentElement.querySelector(':scope > p');
    const s = document.createElement('span'); s.textContent = (getComputedStyle(li).listStyleType.match(/^"(.*)"$/) || [, ''])[1];
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:' + getComputedStyle(li).font;
    document.body.appendChild(s); const gw = s.getBoundingClientRect().width; s.remove();
    B.push({ ulLeft: ul.getBoundingClientRect().left, liTextLeft: lr && lr.left, pLeft: p && p.getBoundingClientRect().left,
      ml: cs.marginLeft, pl: cs.paddingLeft, fs: getComputedStyle(li).fontSize, glyph: s.textContent, glyphW: gw, n: ul.children.length,
      t: li.textContent.trim().slice(0, 40) });
  }
  const one = (e, pe) => { if (!e) return null; const c = getComputedStyle(e, pe); return { content: c.content, color: c.color, float: c.cssFloat, ml: c.marginLeft, w: c.width, fw: c.fontWeight, fvn: c.fontVariantNumeric, ff: c.fontFamily.slice(0, 40), fs: c.fontSize }; };
  const card = document.querySelector('.card ul');
  const C = card && { lst: getComputedStyle(card).listStyleType, liLst: getComputedStyle(card.querySelector('li')).listStyleType, after: one(card.querySelector('li a'), '::after'), n: document.querySelectorAll('.card ul > li').length };
  const fn = document.querySelector('.footnotes ol');
  const D = fn && { lst: getComputedStyle(fn).listStyleType, before: one(fn.querySelector('li'), '::before'), li: one(fn.querySelector('li')), n: fn.children.length, pad: getComputedStyle(fn).padding };
  const G = [...document.querySelectorAll('body *')].filter(e => { const p = getComputedStyle(e).position; if (p !== 'fixed' && p !== 'sticky') return false; const r = e.getBoundingClientRect(); return vis(e) && r.width * r.height > innerWidth * innerHeight * 0.05 && r.bottom > 0 && r.top < innerHeight; })
    .map(e => e.tagName + '.' + e.className + ' ' + getComputedStyle(e).position);
  const body = getComputedStyle(document.body);
  return { iw: innerWidth, lis: lis.length, A, B, C, D, G, body: { ff: body.fontFamily, fs: body.fontSize, lh: body.lineHeight, color: body.color, bg: body.backgroundColor } };
})()`;

const out = {};
await send('Page.enable'); await send('Runtime.enable'); await send('Accessibility.enable');
for (const [w, h, mob] of [[1280, 900, false], [390, 844, true]]) {
  for (const scheme of ['light', 'dark']) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: mob });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await send('Page.navigate', { url: URL });
    await sleep(6000);
    out[`${w}-${scheme}`] = await ev(MEASURE);
  }
}
const roleOf = async sel => {
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: sel });
  if (!q.result?.nodeId) return 'no node';
  const ax = await send('Accessibility.getPartialAXTree', { nodeId: q.result.nodeId, fetchRelatives: false });
  const n = ax.result?.nodes?.[0]; return n ? `${n.role?.value} / ignored=${n.ignored}` : 'no ax';
};
await send('DOM.enable');
out.E = { articleUl: await roleOf('article ul:not(.card ul)'), cardUl: await roleOf('.card ul'), footOl: await roleOf('.footnotes ol') };
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url: URL }); await sleep(6000);
out.F = await ev(String.raw`(() => { const li = [...document.querySelectorAll('article ul li')].find(e => e.checkVisibility() && !e.closest('.card')); const b = getComputedStyle(document.body).color;
  return li && { bodyColor: b, liColor: getComputedStyle(li).color, markerColor: getComputedStyle(li, '::marker').color, forced: matchMedia('(forced-colors: active)').matches }; })()`);
const f = path.join(process.env.TMPDIR || '/tmp', '_tmp-im-orig.json');
writeFileSync(f, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
kill(); process.exit(0);
