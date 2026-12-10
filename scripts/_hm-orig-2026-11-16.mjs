#!/usr/bin/env node
/* _hm-orig-2026-11-16.mjs — textualist.org 原站描邊實測（bundle hairline-mark 的基準）
 * 量：390／1280 兩寬 × light／dark 兩主題，每個可見描邊元素的
 *     font-size、-webkit-text-stroke-width／color、-webkit-text-fill-color、color
 *     ＋ forced-colors 下（1280 light）同一批元素的值與截圖
 * 輸出 captures/textualist-hollow/_hm-orig.json ＋ _hm-orig-<w>-<scheme>.png（hero 裁圖）
 * ⚠ 盲區：只量首頁；style-guide 頁的 footer-ornament 用 /style-guide/ 另外量（同支 URL 清單）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'captures/textualist-hollow');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-hm-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 80; i++) {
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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value; };

const SCAN = `(() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); const w = parseFloat(cs.webkitTextStrokeWidth);
    if (!(w > 0)) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cls = typeof el.className === 'string' ? el.className.split(/\\s+/)[0] : '';
    out.push({ sel: el.tagName.toLowerCase() + (cls ? '.' + cls : ''), txt: el.textContent.trim().slice(0, 14),
      fs: parseFloat(cs.fontSize), w, rel: +(w / parseFloat(cs.fontSize)).toFixed(4),
      sc: cs.webkitTextStrokeColor, fill: cs.webkitTextFillColor, color: cs.color, ff: cs.fontFamily.split(',')[0],
      fw: cs.fontWeight, ls: cs.letterSpacing, rect: [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)] });
  }
  return { bg: getComputedStyle(document.body).backgroundColor, items: out };
})()`;

const result = { measuredAt: new Date().toISOString(), runs: [] };
await send('Page.enable'); await send('Runtime.enable');
for (const url of ['https://api.example.com/', 'https://api.example.com/style-guide/']) {
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    for (const scheme of ['light', 'dark']) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 600 });
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, { name: 'forced-colors', value: 'none' }] });
      await send('Page.navigate', { url }); await sleep(4000);
      const r = await ev(SCAN);
      result.runs.push({ url, w, scheme, forced: false, ...r });
      if (url.endsWith('.org/')) {
        const hero = r.items.find(i => i.sel.startsWith('h1'));
        if (hero) {
          const [x, y, ww, hh] = hero.rect;
          const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, x - 8), y: Math.max(0, y - 8), width: ww + 16, height: hh + 16, scale: 1 }, captureBeyondViewport: true });
          writeFileSync(path.join(OUT, `_hm-orig-${w}-${scheme}.png`), Buffer.from(shot.result.data, 'base64'));
        }
      }
    }
  }
}
// forced-colors（1280 light，首頁）
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'forced-colors', value: 'active' }] });
await send('Page.navigate', { url: 'https://api.example.com/' }); await sleep(4000);
const fr = await ev(SCAN);
result.runs.push({ url: 'https://api.example.com/', w: 1280, scheme: 'light', forced: true, ...fr });
const heroF = fr.items.find(i => i.sel.startsWith('h1'));
if (heroF) {
  const [x, y, ww, hh] = heroF.rect;
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, x - 8), y: Math.max(0, y - 8), width: ww + 16, height: hh + 16, scale: 1 }, captureBeyondViewport: true });
  writeFileSync(path.join(OUT, `_hm-orig-forced.png`), Buffer.from(shot.result.data, 'base64'));
}
writeFileSync(path.join(OUT, '_hm-orig.json'), JSON.stringify(result, null, 2));
for (const run of result.runs) {
  console.log(`${run.url.replace('https://api.example.com', '')} ${run.w} ${run.scheme}${run.forced ? ' FORCED' : ''} bg=${run.bg}`);
  const seen = new Set();
  for (const i of run.items) { const k = i.sel + i.fs; if (seen.has(k)) continue; seen.add(k);
    console.log(`   ${i.sel.padEnd(26)} fs=${i.fs} w=${i.w} rel=${i.rel} sc=${i.sc} fill=${i.fill} ff=${i.ff} "${i.txt}"`); }
}
process.exit(0);
