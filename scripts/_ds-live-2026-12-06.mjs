#!/usr/bin/env node
/* _ds-live-2026-12-06.mjs — Dawn（theme-dawn-demo.myshopify.com）刪除線實況：頁上每一條被畫出來的 line-through
 *
 * 承 _gap-2026-12-04.sh：`text-decoration-line: line-through` bundle=1（verdant-form 一個元件附帶）／capture=124 —— 12-04 表上還沒開的 🔴。
 * _lt-curl-2026-12-06.sh（文字層）：Dawn 首頁 LT 5、<s> 9、visually-hidden 90、sold out 7；product 頁 curl 被 429 擋（沒量到，不是 0）。
 * 原始碼（github.com/Shopify/dawn main）：component-price.css `.price--on-sale .price-item--regular{line-through; rgba(fg,.75); 1.3rem}`、
 *   component-product-variant-picker.css `.product-form__input--pill input:disabled|.disabled + label{border rgba(fg,.1); color rgba(fg,.6); line-through}`
 *
 * 量（1280×900，light；捲到底再回頂）：每頁所有可見元素 computed `text-decoration-line` 含 line-through
 *   STRUCK   可見且被畫線的元素數（🔴 只數「自己宣告」的：父層沒畫線 —— 線會傳給子孫但不會出現在子孫的 computed 上，所以不會重複）
 *   每一個：tag／class／字／字級／字色／線色（text-decoration-color）／線寬（thickness）／語意標記（<s>、<del>、disabled input 的 label）
 *   VHLBL    這個被畫線的東西，畫面外有沒有一段文字說明它的意思（同父層裡前一個 visually-hidden 兄弟、或自己裡面的 visually-hidden 子孫）
 *   FCOLOR   forced-colors 模擬下的字色與線色：dim 色會不會被拉回 CanvasText（「變淡」這個線索會消失，只剩線）
 * ⚠ 盲區：線若是 ::before／背景漸層畫的斜線（swatch 售完常用）不算 line-through，本支不數；shadow DOM 不進
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ds-'));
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
  const vh = el => { if (!el || el.nodeType !== 1) return false; const c = getComputedStyle(el); const r = el.getBoundingClientRect();
    return (c.position === 'absolute' && (r.width <= 1 || r.height <= 1 || /rect\(0/.test(c.clip) || c.clipPath.includes('inset(50%'))) || /visually-hidden|sr-only/.test(el.className); };
  const out = [];
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    if (!cs.textDecorationLine.includes('line-through')) continue;
    const pc = e.parentElement && getComputedStyle(e.parentElement);
    if (pc && pc.textDecorationLine.includes('line-through')) continue;
    if (!e.checkVisibility()) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    let lbl = '';
    let p = e.previousElementSibling; if (p && vh(p)) lbl = 'prev:' + p.textContent.trim();
    if (!lbl && e.parentElement) { let q = e.parentElement.previousElementSibling; if (q && vh(q)) lbl = 'parentPrev:' + q.textContent.trim(); }
    if (!lbl) { const inner = [...e.querySelectorAll('*')].find(vh); if (inner) lbl = 'child:' + inner.textContent.trim(); }
    let sem = e.tagName.toLowerCase();
    if (e.closest('s')) sem = 's'; else if (e.closest('del')) sem = 'del';
    if (e.tagName === 'LABEL' && e.htmlFor) { const inp = document.getElementById(e.htmlFor); if (inp) sem = 'label for ' + inp.type + (inp.disabled ? ':disabled' : '') + (inp.classList.contains('disabled') ? '.disabled' : '') + (inp.checked ? ':checked' : ''); }
    out.push({ tag: e.tagName.toLowerCase(), cls: (e.className + '').slice(0, 70), text: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30),
      fs: cs.fontSize, color: cs.color, deco: cs.textDecorationColor, thick: cs.textDecorationThickness, style: cs.textDecorationStyle,
      border: cs.borderTopColor + ' ' + cs.borderTopStyle, sem, lbl: lbl.slice(0, 60), y: Math.round(r.y + scrollY) });
  }
  return out;
})()`;

const pages = ['https://api.example.com/', ...process.argv.slice(2)];
const result = {};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
for (const u of pages) {
  await send('Page.navigate', { url: u });
  await sleep(4500);
  const title = await ev('document.title'); const nss = await ev('document.styleSheets.length');
  await ev('(async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0)})()');
  await sleep(600);
  const base = await ev(SCAN);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] });
  await sleep(400);
  const fc = await ev(SCAN);
  // forced-colors 下「已選取」的線索：原站 forced-colors 區塊把 :checked + label 改 underline（底色會被強制成 Canvas，填色不見）
  const chk = await ev(`[...document.querySelectorAll('.product-form__input--pill input:checked + label')].map(l => { const c = getComputedStyle(l); const i = document.getElementById(l.htmlFor); return (i.className || '-') + ' → line=' + c.textDecorationLine + ' bg=' + c.backgroundColor + ' color=' + c.color + ' outline=' + c.outlineStyle; })`);
  if (Array.isArray(chk) && chk.length) console.log('  FC :checked pill: ' + chk.join(' ｜ '));
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  result[u] = { title, sheets: nss, base, fc };
  console.log(`\n### ${u}  title=${JSON.stringify(title)} sheets=${nss}  STRUCK=${Array.isArray(base) ? base.length : 'ERR'}`);
  if (!Array.isArray(base)) { console.log(JSON.stringify(base).slice(0, 300)); continue; }
  const groups = {};
  base.forEach((b, i) => { const k = `${b.sem} | ${b.cls.slice(0, 40)} | fs ${b.fs} | color ${b.color} | deco ${b.deco} | thick ${b.thick} | lbl ${b.lbl ? b.lbl.split(':')[0] + ':' + b.lbl.split(':').slice(1).join(':').slice(0, 30) : '—'} | FC color ${fc[i]?.color} deco ${fc[i]?.deco}`; (groups[k] ||= []).push(b.text); });
  for (const [k, v] of Object.entries(groups)) console.log(`  ×${v.length}  ${k}\n       e.g. ${v.slice(0, 4).join(' / ')}`);
}
writeFileSync(path.join(process.env.TMPDIR || '/tmp', 'ds-live-2026-12-06.json'), JSON.stringify(result, null, 1));
kill(); process.exit(0);
