#!/usr/bin/env node
/* _cd-look-2026-11-24.mjs — careem ar-AE 外觀實測（寫 bundle 的色／字／尺寸只用這裡量到的值，G-222⑦）
 * 對指定元素讀 computed：背景、字色、邊框、圓角、內距、字級、字重、行高、rect；hero 輪播與服務卡、頁尾、header。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-cdl-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };
const SCAN = String.raw`(() => {
  const pick = el => { if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect();
    return { tag: el.tagName.toLowerCase(), cls: (el.getAttribute('class') || '').slice(0, 140), txt: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40),
      bg: c.backgroundColor, bgi: c.backgroundImage.slice(0, 80), color: c.color, border: c.border, radius: c.borderRadius, pad: c.padding, fs: c.fontSize, fw: c.fontWeight, lh: c.lineHeight, ls: c.letterSpacing, shadow: c.boxShadow, gap: c.gap,
      rect: [r.left, r.top + scrollY, r.width, r.height].map(Math.round) }; };
  const byText = (sel, t) => [...document.querySelectorAll(sel)].find(e => e.textContent.trim().startsWith(t));
  const svcA = [...document.querySelectorAll('svg')].find(s => /rtl:-scale-x-100/.test(s.getAttribute('class') || ''))?.closest('a');
  const out = {
    header: pick(document.querySelector('header')),
    headerInner: pick(document.querySelector('header nav') ),
    navLink: pick(byText('header a', 'طعام')),
    login: pick(byText('header a, header button', 'تسجيل الدخول')),
    download: pick(byText('header a, header button', 'حمّل التطبيق')),
    en: pick(document.querySelector('header a[lang=en]')),
    heroKicker: pick(byText('main p, main span, main h1, main div', 'تطبيق كل شيء')),
    h1: pick(document.querySelector('h1')),
    heroBtns: [...document.querySelectorAll('main a, main button')].filter(e => /lozenge/.test(e.className)).slice(0, 3).map(pick),
    h2s: [...document.querySelectorAll('h2')].slice(0, 6).map(pick),
    svcA: pick(svcA), svcTitle: pick(svcA?.querySelector('h3, [class*=title]')), svcDesc: pick(svcA?.querySelector('p')), svcCta: pick(svcA?.querySelector('svg')?.parentElement), svcSvg: pick(svcA?.querySelector('svg')),
    svcWrap: pick(svcA?.parentElement), svcWrap2: pick(svcA?.parentElement?.parentElement),
    sections: [...document.querySelectorAll('main > section, main > div > section')].slice(0, 8).map(pick),
    footer: pick(document.querySelector('footer')), footLink: pick(document.querySelector('footer a')), footP: pick(document.querySelector('footer p')),
    bodyBg: getComputedStyle(document.body).backgroundColor, rootVars: ['--color-nearly-black','--color-primary','--spacing','--radius-lg'].map(v => v + '=' + getComputedStyle(document.documentElement).getPropertyValue(v)),
  };
  return out;
})()`;
const url = process.argv[2] || 'https://api.example.com/ar-ae/';
await send('Page.enable'); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url }); await sleep(9000);
const r = await ev(SCAN);
const f = path.join(process.env.TMPDIR || '/tmp', 'cd-look.json'); writeFileSync(f, JSON.stringify(r, null, 1));
console.log(JSON.stringify(r, null, 1).slice(0, 14000));
kill(); process.exit(0);
