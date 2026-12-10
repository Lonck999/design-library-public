#!/usr/bin/env node
/* _dr-snap-2026-11-17.mjs — 「inset／box-shadow 不進位」這句話在**畫面上**是不是真的？（G-209：寫進交付檔的「為什麼」要先量）
 *
 * 起因：_dr-claims ⑤ 第一輪，反事實（Frame ::before inset .5px）在 DPR1 下頂排像素跟 baseline 完全一樣 ——
 *       computed inset 是 0.5px 沒錯，但 Chrome **畫背景時會把盒子邊緣吸附到像素格**，所以畫面不見得糊。
 * 量：同一頁放 4 個 frame，各自起點在 y + 0／.25／.5／.75（CSS px），::before inset 分別用 .5px 與 1px；
 *     另放 box-shadow inset 0 0 0 .5px 與 1px 的方塊。逐排印出頂邊附近 4 排像素（DPR 由 DSF 環境變數決定）。
 * 用法：DSF=1|3 node scripts/_dr-snap-2026-11-17.mjs
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DSF = process.env.DSF || '1';
const port = 9300 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-snap-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--force-device-scale-factor=${DSF}`, '--headless=new', '--no-first-run', '--window-size=800,600', '--hide-scrollbars'], { stdio: 'ignore' });
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = `<!doctype html><style>:root{--bw:calc(1px / var(--d,1))}body{margin:0;background:#000}.f{position:absolute;left:20px;width:60px;height:30px}
.f::before{content:"";position:absolute;background:#808080}.f::after{content:"";position:absolute;inset:0;border:var(--bw,1px) solid rgb(255 255 255 / .5)}
.a::before{inset:.5px}.b::before{inset:var(--bw,1px)}.s{position:absolute;left:20px;width:60px;height:30px;background:#808080}</style>
${[0, .25, .5, .75].map((o, i) => `<div class="f a" style="top:${20 + i * 40 + o}px"></div><div class="f b" style="left:120px;top:${20 + i * 40 + o}px"></div>`).join('')}
<div class="s" style="top:200px;box-shadow:inset 0 0 0 .5px #fff"></div><div class="s" style="left:120px;top:200px;box-shadow:inset 0 0 0 1px #fff"></div>`;
writeFileSync('/tmp/_dr-snap.html', page.replace('--d,1', '--d,' + DSF));
let ws; for (let i = 0; i < 60 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!ws) await sleep(250); }
const sock = new WebSocket(ws); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map(); sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Page.enable'); await send('Page.navigate', { url: 'file:///tmp/_dr-snap.html' }); await sleep(800);
const shot = (await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).result.data;
const D = +DSF;
const rows = await ev(`new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const at = (x, y) => [...g.getImageData(Math.round(x * ${D}), y, 1, 1).data].slice(0, 3).join(',');
  const out = [];
  for (const [label, x, top] of [${[0, .25, .5, .75].map((o, i) => `['inset .5 @+${o}', 50, ${20 + i * 40 + o}], ['inset 1dp @+${o}', 150, ${20 + i * 40 + o}]`).join(',')}, ['shadow .5', 50, 200], ['shadow 1', 150, 200]]) {
    const y0 = Math.floor(top * ${D}); const r = []; for (let y = y0 - 1; y < y0 + ${D * 2 + 2}; y++) r.push(at(x, y)); out.push(label + ': ' + r.join(' | ')); }
  res(out); }; im.src = 'data:image/png;base64,${shot}'; })`);
console.log(`DSF=${DSF}（每列：頂邊上一排起，逐裝置像素排）`); for (const r of rows) console.log('  ' + r);
process.exit(0);
