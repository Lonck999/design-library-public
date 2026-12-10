#!/usr/bin/env node
/* _bc-orig-2026-11-27.mjs — count-adaptive 第 1 份原站實測：IKEA us/en 的 bento（依張數換 grid-template-areas）＋麵包屑＋單張點點
 *
 * 量（真瀏覽器 live，Emulation light，mobile:false —— G-224③ 不用 innerWidth 判溢出）：
 *   B1  首頁每個 .hri-bento-box：子數、computed grid-template-areas（1440／390）、每格 grid-area 與 rect
 *   B2  壓力：把第一個 bento 複製到頁尾，子項換成 N 個（N=1…7，循環複製原子項），量 template、每格 rect、
 *       有沒有格子落在隱式格線（rect 寬或高 0、或兩格重疊）、整個盒子的高 —— 原站只寫到 5，6／7 會怎樣
 *   B3  4 欄模板的 @media 條件（樣式表裡 grid-template-areas 含 "a a b" 的規則所在 media）
 *   B4  樣式表裡所有 .listing-dot-indicator__dot-container:only-child／breadcrumb nth-last-child 規則與頁上實例
 *   B5  分類頁（/cat/）麵包屑：1440／390 每一項 display 與 ::after content
 * 輸出 captures/bento-count/_bc-orig.json
 * 🔴 --self-test：data: 頁一個 3 子 grid（:has(> :nth-child(3):last-child) 換模板）⇒ B1 讀到 areas "a a" "b c"
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-bco-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1440,900', '--hide-scrollbars'], { stdio: 'ignore' });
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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { err: r.result.exceptionDetails.exception?.description?.slice(0, 300) }; return r.result?.result?.value; };
const size = async (w, h) => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(900); };

const B1 = String.raw`(() => [...document.querySelectorAll('.hri-bento-box')].map((b, i) => {
  const br = b.getBoundingClientRect();
  return { i, n: b.children.length, areas: getComputedStyle(b).gridTemplateAreas, cols: getComputedStyle(b).gridTemplateColumns, rows: getComputedStyle(b).gridTemplateRows, h: Math.round(br.height),
    kids: [...b.children].map(c => { const r = c.getBoundingClientRect(); return { area: getComputedStyle(c).gridArea, x: Math.round(r.x - br.x), y: Math.round(r.y - br.y), w: Math.round(r.width), h: Math.round(r.height), cls: (c.className || '').toString().split(' ')[0] }; }) };
}))()`;

const B2 = n => String.raw`(() => {
  const src = document.querySelector('.hri-bento-box'); if (!src) return { err: 'no bento' };
  document.querySelectorAll('[data-bc-stress]').forEach(e => e.remove());
  const wrap = src.parentElement.cloneNode(false); wrap.setAttribute('data-bc-stress', ''); wrap.style.width = getComputedStyle(src.parentElement).width;
  const box = src.cloneNode(false); wrap.appendChild(box);
  const kids = [...src.children];
  for (let k = 0; k < ${n}; k++) box.appendChild(kids[k % kids.length].cloneNode(true));
  src.parentElement.after(wrap);
  const br = box.getBoundingClientRect();
  const rs = [...box.children].map(c => { const r = c.getBoundingClientRect(); return { area: getComputedStyle(c).gridArea, x: Math.round(r.x - br.x), y: Math.round(r.y - br.y), w: Math.round(r.width), h: Math.round(r.height) }; });
  let overlap = 0; for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) { const A = rs[a], B = rs[b]; if (A.x < B.x + B.w - 1 && B.x < A.x + A.w - 1 && A.y < B.y + B.h - 1 && B.y < A.y + A.h - 1) overlap++; }
  const zero = rs.filter(r => r.w < 2 || r.h < 2).length;
  const out = { n: ${n}, areas: getComputedStyle(box).gridTemplateAreas, cols: getComputedStyle(box).gridTemplateColumns, rows: getComputedStyle(box).gridTemplateRows, h: Math.round(br.height), w: Math.round(br.width), overlap, zero, kids: rs };
  wrap.remove(); return out;
})()`;

const B3 = String.raw`(() => {
  const out = []; let blocked = 0;
  const walk = (rs, conds) => { for (const r of rs) {
    if (r.styleSheet) { try { walk(r.styleSheet.cssRules, conds); } catch { blocked++; } continue; }
    if (r.constructor.name === 'CSSMediaRule') { walk(r.cssRules, conds.concat(r.conditionText)); continue; }
    if (r.constructor.name === 'CSSContainerRule') { walk(r.cssRules, conds.concat('@container ' + r.conditionText)); continue; }
    if (r.selectorText && /hri-bento-box(?![-\w])|listing-dot-indicator__dot-container|breadcrumb__list-item|overflow-carousel__content:has|hnf-menu__promotion:last-child/.test(r.selectorText) && /:has\(|:nth-|:only-|:first-child|:last-child/.test(r.selectorText))
      out.push({ sel: r.selectorText.slice(0, 200), conds, css: r.style.cssText.slice(0, 200) });
    if (r.cssRules) { try { walk(r.cssRules, conds); } catch {} }
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, []); } catch { blocked++; } }
  const dots = [...document.querySelectorAll('.listing-dot-indicator__dot-container')].map(d => ({ only: d.parentElement.children.length === 1, kids: d.parentElement.children.length, vis: getComputedStyle(d).visibility }));
  return { blocked, rules: out, dots };
})()`;

const B5 = String.raw`(() => [...document.querySelectorAll('.hnf-breadcrumb__list-item, [class*="breadcrumb"] li')].slice(0, 12).map((li, i, a) => ({ i, of: a.length, cls: li.className.toString().slice(0, 80), text: li.textContent.trim().slice(0, 30), display: getComputedStyle(li).display, after: getComputedStyle(li, '::after').content, w: Math.round(li.getBoundingClientRect().width) })))()`;

async function nav(url, wait = 9000) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await size(1440, 900);
  await send('Page.navigate', { url });
  await sleep(wait);
}

if (process.argv.includes('--self-test')) {
  const html = `<style>.hri-bento-box{display:grid;grid-template-columns:1fr 1fr}.hri-bento-box>:first-child{grid-area:a}.hri-bento-box>:nth-child(2){grid-area:b}.hri-bento-box>:nth-child(3){grid-area:c}.hri-bento-box:has(> :nth-child(3):last-child){grid-template-areas:"a a" "b c"}.hri-bento-box>*{height:40px}</style><div><div class="hri-bento-box"><i>1</i><i>2</i><i>3</i></div></div>`;
  await nav('data:text/html,' + encodeURIComponent(html), 800);
  const r = await ev(B1);
  const ok = r?.[0]?.areas === '"a a" "b c"' && r[0].n === 3;
  console.log(ok ? '✓ self-test B1' : '✗ self-test B1', JSON.stringify(r?.[0]?.areas));
  const s = await ev(B2(4));
  const ok2 = s && s.n === 4 && s.areas === 'none';
  console.log(ok2 ? '✓ self-test B2（4 個沒有模板 ⇒ areas none）' : '✗ self-test B2', JSON.stringify({ areas: s?.areas, overlap: s?.overlap }));
  kill(); process.exit(ok && ok2 ? 0 : 1);
}

const out = { url: 'https://api.example.com/us/en/', at: new Date().toISOString() };
await nav(out.url);
for (const [w, h] of [[1440, 900], [1024, 768], [390, 844]]) {
  await size(w, h);
  out[`B1@${w}`] = await ev(B1);
  out[`B2@${w}`] = [];
  for (let n = 1; n <= 7; n++) out[`B2@${w}`].push(await ev(B2(n)));
}
await size(1440, 900);
out.B3 = await ev(B3);
out.cat = 'https://api.example.com/us/en/cat/sofas-fu003/';
await nav(out.cat);
out['B5@1440'] = await ev(B5); out['B3cat'] = await ev(B3);
await size(390, 844); out['B5@390'] = await ev(B5);
writeFileSync('captures/bento-count/_bc-orig.json', JSON.stringify(out, null, 1));
for (const w of [1440, 1024, 390]) {
  console.log(`== ${w} 首頁 bento`);
  for (const b of out[`B1@${w}`] || []) console.log(`  #${b.i} n=${b.n} h=${b.h} areas=${b.areas} cols=${b.cols}`);
  console.log(`== ${w} 壓力 N=1..7`);
  for (const s of out[`B2@${w}`]) console.log(`  N=${s.n} h=${s.h} overlap=${s.overlap} zero=${s.zero} areas=${s.areas} rows=${s.rows}`);
}
console.log('== B3 規則'); for (const r of out.B3.rules) console.log(`  ${r.sel.slice(0, 110)} @ ${r.conds.join(' ∧ ')} { ${r.css.slice(0, 80)} }`);
console.log('== dots', JSON.stringify(out.B3.dots));
console.log('== 分類頁麵包屑 1440', JSON.stringify(out['B5@1440']));
console.log('== 分類頁麵包屑 390', JSON.stringify(out['B5@390']));
kill();
