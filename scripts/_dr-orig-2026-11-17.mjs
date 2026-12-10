#!/usr/bin/env node
/* _dr-orig-2026-11-17.mjs — device-hairline 第 1 份（linear.app）原站實測。
 * 🔴 DPR 用 Chrome 啟動旗標（DSF 環境變數）；CDP Emulation 的 deviceScaleFactor 不影響邊框進位（見 _hair-live 檔頭）。
 * 量：--border-hairline 的值、可見元素邊框的「裝置像素寬」分佈（computed × DPR）、::before 內層 inset、深淺兩主題的髮絲線色。
 * 用法：DSF=1|2|3 node scripts/_dr-orig-2026-11-17.mjs  → 印出並寫 captures/linear-hairline/_dr-orig-<DSF>.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeFileSync } from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ts-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--force-device-scale-factor=' + (process.env.DSF || '2'), '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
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
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ result: { timeout: method } }); } }, 20000); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const M = `(() => {
  const dpr = devicePixelRatio;
  const tok = getComputedStyle(document.documentElement).getPropertyValue('--border-hairline').trim();
  const dist = {}; const ex = {}; let n = 0;
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    for (const s of ['Top','Right','Bottom','Left']) {
      if (cs['border'+s+'Style'] === 'none') continue;
      const w = parseFloat(cs['border'+s+'Width']); if (!(w > 0)) continue;
      const dp = Math.round(w * dpr * 100) / 100; dist[dp] = (dist[dp] || 0) + 1; n++;
      if (!ex[dp]) ex[dp] = (el.className && typeof el.className === 'string' ? el.className.split(/\\s+/)[0] : el.tagName) + ' ' + cs['border'+s+'Width'] + ' ' + cs['border'+s+'Color'];
    }
  }
  const inner = [];
  for (const el of document.querySelectorAll('[class*="initiativesBox"],[class*="cmdkContainer"],[class*="pulse"]')) {
    const b = getComputedStyle(el, '::before'); if (b.content === 'none') continue;
    inner.push({ cls: String(el.className).split(/\\s+/)[0], border: getComputedStyle(el).borderTopWidth, beforeInset: b.top + ' ' + b.left });
    if (inner.length >= 4) break;
  }
  const theme = document.documentElement.dataset.theme || document.documentElement.className;
  const rs = getComputedStyle(document.documentElement);
  const cols = ['--color-border-translucent','--color-border-translucent-strong','--color-border-tertiary','--color-line-primary','--color-bg-primary','--color-text-primary'].map(v => v + '=' + rs.getPropertyValue(v).trim());
  return { dpr, tok, sides: n, dist, ex, inner, theme, cols };
})()`;
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: 'https://api.example.com/' });
await sleep(7000);
await ev('window.scrollTo(0, document.body.scrollHeight/2)'); await sleep(800); await ev('window.scrollTo(0, 0)'); await sleep(500);
const out = { dark: await ev(M) };
await ev(`document.documentElement.setAttribute('data-theme','light'); document.documentElement.classList.remove('dark'); document.documentElement.classList.add('light')`); await sleep(600);
out.light = await ev(M);
console.log(JSON.stringify(out, null, 1));
writeFileSync(new URL('../captures/linear-hairline/_dr-orig-' + (process.env.DSF || '2') + '.json', import.meta.url), JSON.stringify(out, null, 1));
process.exit(0);
