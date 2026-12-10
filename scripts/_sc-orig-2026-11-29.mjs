#!/usr/bin/env node
/* _sc-orig-2026-11-29.mjs — count-adaptive 第 2 份原站實測：CNN 首頁 .container_standard（「至少 2 個」才換欄、單項 :only-child、奇數補滿）
 *
 * 量（真瀏覽器 live，Emulation light，mobile:false —— 溢出不跟 innerWidth 比）：
 *   S1  首頁每個 .container_standard__field-links：子項數、computed grid-template-columns、cards-wrapper 寬（＝@container standard 的寬）
 *   S2  壓力：複製第一個 standard 容器到原位後面，子項換成 N 個（N=1…7，循環複製原子項），
 *       容器寬強制為 W（1200／650／540／400），量 field-links 欄、每個 item（first-of-type 是 display:contents ⇒ 量它的兩個 link）rect、
 *       有沒有重疊、最後一個 item 是否跨滿（寬＝field-links 寬）、field-wrapper 高
 *   S3  樣式表裡 container_standard 的數量規則（:only-child／:not(:only-child)／:has(> …:nth-of-type(2))／:last-child:nth-of-type(2n)）與它所在的 @media ∧ @container
 * 輸出 captures/standard-count/_sc-orig.json
 * 🔴 --self-test：data: 頁一個 grid（:has(> i:nth-of-type(2)) 換 1fr 1fr）⇒ 1 個子 cols 單欄、3 個子 cols 兩欄
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sco-'));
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

const S1 = String.raw`(() => [...document.querySelectorAll('.container_standard__field-links')].map((f, i) => {
  const cw = f.closest('.container_standard__cards-wrapper');
  return { i, n: f.children.length, cols: getComputedStyle(f).gridTemplateColumns, cw: cw ? Math.round(cw.getBoundingClientRect().width) : null,
    head: (f.querySelector('.container__headline-text') || f).textContent.trim().slice(0, 40) };
}))()`;

// 每個 item 的「可見盒」：first-of-type 是 display:contents ⇒ 用它子元素的聯集
const S2 = (n, W) => String.raw`(() => {
  const src = document.querySelector('.container_standard__field-links'); if (!src) return { err: 'no standard' };
  document.querySelectorAll('[data-sc-stress]').forEach(e => e.remove());
  const cont = src.closest('.container_standard');
  const clone = cont.cloneNode(true); clone.setAttribute('data-sc-stress', '');
  const cw = clone.querySelector('.container_standard__cards-wrapper'); cw.style.width = '${W}px'; cw.style.maxWidth = 'none';
  const fl = clone.querySelector('.container_standard__field-links');
  const kids = [...fl.children]; fl.replaceChildren();
  for (let k = 0; k < ${n}; k++) fl.appendChild(kids[k % kids.length].cloneNode(true));
  cont.after(clone);
  const fr = fl.getBoundingClientRect();
  const box = el => { const cs = getComputedStyle(el); if (cs.display === 'contents') { let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; for (const c of el.children) { const r = c.getBoundingClientRect(); if (r.width < 1 && r.height < 1) continue; x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom); } return { x: x1, y: y1, w: x2 - x1, h: y2 - y1, contents: true }; } const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const rs = [...fl.children].map(c => { const b = box(c); return { x: Math.round(b.x - fr.x), y: Math.round(b.y - fr.y), w: Math.round(b.w), h: Math.round(b.h), contents: !!b.contents, col: getComputedStyle(c).gridColumn }; });
  let overlap = 0; for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) { const A = rs[a], B = rs[b]; if (A.x < B.x + B.w - 1 && B.x < A.x + A.w - 1 && A.y < B.y + B.h - 1 && B.y < A.y + A.h - 1) overlap++; }
  const last = rs[rs.length - 1];
  const fw = clone.querySelector('.container_standard__field-wrapper');
  const out = { n: ${n}, W: ${W}, cols: getComputedStyle(fl).gridTemplateColumns, flW: Math.round(fr.width), h: Math.round(fw.getBoundingClientRect().height),
    afterDisplay: getComputedStyle(fw, '::after').display, overlap, lastFull: last ? Math.abs(last.w - fr.width) < 2 : null, kids: rs };
  clone.remove(); return out;
})()`;

const S3 = String.raw`(() => {
  const out = []; let blocked = 0;
  const walk = (rs, conds) => { for (const r of rs) {
    const nm = r.constructor.name;
    if (nm === 'CSSImportRule') { try { walk(r.styleSheet.cssRules, conds); } catch { blocked++; } continue; }
    if (nm === 'CSSMediaRule') { walk(r.cssRules, conds.concat('@media ' + r.conditionText)); continue; }
    if (nm === 'CSSContainerRule') { walk(r.cssRules, conds.concat('@container ' + r.containerName + ' ' + r.containerQuery)); continue; }
    if (r.selectorText && /container_standard__/.test(r.selectorText) && /:has\(|:only-|:nth-|:not\(:only/.test(r.selectorText))
      out.push({ sel: r.selectorText.slice(0, 220), conds, css: r.style.cssText.slice(0, 220) });
    if (r.cssRules) { try { walk(r.cssRules, conds); } catch {} }
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, []); } catch { blocked++; } }
  return { blocked, rules: out };
})()`;

async function nav(url, wait = 10000) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await size(1440, 900);
  await send('Page.navigate', { url });
  await sleep(wait);
}

if (process.argv.includes('--self-test')) {
  const html = `<style>.container_standard__field-links{display:grid;grid-template-columns:1fr}.container_standard__field-links:has(> i:nth-of-type(2)){grid-template-columns:1fr 1fr}i{display:block;height:20px}</style><div class="container_standard"><div class="container_standard__cards-wrapper"><div class="container_standard__field-wrapper"><div class="container_standard__field-links"><i>1</i><i>2</i><i>3</i></div></div></div></div>`;
  await nav('data:text/html,' + encodeURIComponent(html), 800);
  const a = await ev(S2(1, 400)), b = await ev(S2(3, 400));
  const ok = a && b && a.cols.split(' ').length === 1 && b.cols.split(' ').length === 2 && b.overlap === 0;
  console.log(ok ? '✓ self-test S2（1 個單欄、3 個兩欄）' : '✗ self-test S2', JSON.stringify({ a: a?.cols, b: b?.cols, err: a?.err || b?.err }));
  kill(); process.exit(ok ? 0 : 1);
}

// S4：視覺 token 的 computed（色、字、框）—— --s4 只跑這段
const S4 = String.raw`(() => {
  const pick = (sel, props) => { const el = document.querySelector(sel); if (!el) return { sel, miss: true }; const cs = getComputedStyle(el); const o = { sel }; for (const p of props) o[p] = cs.getPropertyValue(p); return o; };
  const T = ['color', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-transform'];
  const root = getComputedStyle(document.documentElement);
  const v = n => root.getPropertyValue(n).trim();
  return {
    vars: Object.fromEntries(['--primitive-color-red-500', '--primitive-color-red-400', '--primitive-color-brand-primary', '--semantic-color-type-accent', '--semantic-color-border-quartenary', '--semantic-color-type-primary', '--semantic-color-type-secondary', '--semantic-color-type-quartenary', '--semantic-radius-md', '--semantic-color-bg-secondary'].map(n => [n, v(n)])),
    lead: pick('.container_standard__item:first-of-type .container_standard__headline', T),
    leadText: pick('.container_standard__item:first-of-type .container__headline-text', T.concat(['text-decoration-line'])),
    desc: pick('.container_standard__item:first-of-type .container__description', T),
    sec: pick('.container_standard__item:not(:first-of-type) .container_standard__headline', T),
    secItem: pick('.container_standard__item:not(:first-of-type)', ['border-top', 'padding-top']),
    credit: pick('.container_standard .image__credit', T.concat(['text-align'])),
    pic: pick('.container_standard .image__picture', ['border-radius']),
    title: pick('.container__title-text', T),
    signin: pick('.user-account-nav__text-button', T.concat(['background-color', 'border', 'border-radius', 'padding', 'height'])),
    label: pick('.container__text-label--type-breaking, .container__text-label--type-live-video, [class*="text-label--type-"]:not(:empty)', T),
    bodyBg: getComputedStyle(document.body).backgroundColor,
  };
})()`;
if (process.argv.includes('--s4')) {
  await nav('https://api.example.com/');
  const r = await ev(S4); writeFileSync('captures/standard-count/_sc-orig-s4.json', JSON.stringify(r, null, 1)); console.log(JSON.stringify(r, null, 1)); kill(); process.exit(0);
}

const out = { url: 'https://api.example.com/', at: new Date().toISOString() };
await nav(out.url);
out.title = await ev('document.title');
for (const [vw, vh] of [[1440, 900], [800, 900]]) {
  await size(vw, vh);
  out[`S1@${vw}`] = await ev(S1);
  out[`S2@${vw}`] = [];
  for (const W of vw === 1440 ? [1200, 650] : [650, 540, 400]) for (let n = 1; n <= 7; n++) out[`S2@${vw}`].push(await ev(S2(n, W)));
}
await size(1440, 900);
out.S3 = await ev(S3);
writeFileSync('captures/standard-count/_sc-orig.json', JSON.stringify(out, null, 1));
console.log('title', out.title);
for (const vw of [1440, 800]) {
  console.log(`== 視窗 ${vw} 首頁 standard`);
  for (const b of out[`S1@${vw}`] || []) console.log(`  #${b.i} n=${b.n} cw=${b.cw} cols=${b.cols} ｜ ${b.head}`);
  console.log(`== 視窗 ${vw} 壓力`);
  for (const s of out[`S2@${vw}`]) console.log(s.err ? `  ERR ${s.err}` : `  W=${s.W} N=${s.n} cols=${s.cols} h=${s.h} after=${s.afterDisplay} overlap=${s.overlap} lastFull=${s.lastFull} kids=${s.kids.map(k => `${k.x},${k.y} ${k.w}x${k.h}`).join(' | ')}`);
}
console.log('== S3 規則 blocked=' + out.S3.blocked); for (const r of out.S3.rules) console.log(`  ${r.sel.slice(0, 120)} @ ${r.conds.join(' ∧ ') || '-'} { ${r.css.slice(0, 90)} }`);
kill();
