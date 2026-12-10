#!/usr/bin/env node
/* _ds-orig-2026-12-06.mjs —（由 _ds-live 改）Dawn 原站元件 computed：價格兩態、pill 四態、加入購物車鈕、徽章、卡片 —— 寫 bundle 的逐字依據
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


const PICK = String.raw`(() => {
  const sels = ['.price--on-sale .price-item--regular', '.price--on-sale .price-item--sale', '.price:not(.price--on-sale) .price__regular .price-item--regular',
    '.price__badge-sale', '.price__badge-sold-out', '.card__badge .badge', '.product-form__input--pill label', '.product-form__submit', '.product-form__input .form__label',
    '.card-information', '.card__heading', '.card--standard .card__inner', '.product__title h1', '.quantity', 'body', 'h2', '.button--secondary', '.header__menu-item'];
  const o = {};
  for (const s of sels) {
    const els = [...document.querySelectorAll(s)].filter(e => e.checkVisibility());
    o[s] = els.slice(0, 6).map(e => { const c = getComputedStyle(e); const inp = e.htmlFor && document.getElementById(e.htmlFor);
      return { t: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), fs: c.fontSize, fw: c.fontWeight, lh: c.lineHeight, ls: c.letterSpacing, color: c.color, bg: c.backgroundColor,
        bd: c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor, rad: c.borderTopLeftRadius, pad: c.padding, h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width),
        deco: c.textDecorationLine, sh: c.boxShadow.slice(0, 120), ff: c.fontFamily.slice(0, 40), st: inp ? (inp.className + (inp.checked ? ' checked' : '') + (inp.disabled ? ' disabled' : '')) : '' }; });
    o[s + ' (n)'] = els.length;
  }
  return o;
})()`;
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
for (const u of ['https://api.example.com/', ...process.argv.slice(2)]) {
  await send('Page.navigate', { url: u }); await sleep(4500);
  const r = await ev(PICK); if (!r || r.exceptionDetails || r.type) console.log(JSON.stringify(r).slice(0, 400));
  console.log('\n### ' + u);
  for (const [k, v] of Object.entries(r || {})) { if (k.endsWith('(n)')) continue; if (!v.length) continue; console.log('  ' + k + '  n=' + r[k + ' (n)']); for (const x of v) console.log('     ' + JSON.stringify(x)); }
}
kill(); process.exit(0);
