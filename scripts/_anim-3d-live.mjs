// animista 線上實測：perspective 容器與 3D 變換是否真的在跑（靜止 vs 互動後）
// 仿 _cb-3d-live.mjs 的做法：量 computed 值，不看原始碼
import { spawn } from 'node:child_process';
import http from 'node:http';
import { rmSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(join(tmpdir(), 'anim3d-'));
const proc = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new',
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--window-size=1440,900',
  'about:blank',
], { stdio: 'ignore', detached: true });
const cleanup = () => { try { process.kill(-proc.pid, 'SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'uncaughtException']) process.on(s, () => { cleanup(); process.exit(1); });

const getJSON = u => new Promise((res, rej) => http.get(u, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on('error', rej));
let target;
for (let i = 0; i < 60; i++) { try { const t = await getJSON(`http://127.0.0.1:${PORT}/json/list`); target = t.find(x => x.type === 'page' && x.webSocketDebuggerUrl); if (target) break; } catch {} await new Promise(r => setTimeout(r, 300)); }
if (!target) { console.error('Chrome 沒起來'); process.exit(1); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

const COUNT = `(() => {
  const all = [...document.querySelectorAll('*')];
  const persp = all.filter(e => { const p = getComputedStyle(e).perspective; return p && p !== 'none'; });
  const p3d = all.filter(e => getComputedStyle(e).transformStyle === 'preserve-3d');
  const m3d = all.filter(e => (getComputedStyle(e).transform || '').startsWith('matrix3d'));
  const anim = all.filter(e => { const a = getComputedStyle(e).animationName; return a && a !== 'none'; });
  return JSON.stringify({
    total: all.length,
    perspective: persp.length,
    perspectiveSel: persp.slice(0,8).map(e => (e.tagName+'.'+[...e.classList].join('.')).slice(0,60) + ' → ' + getComputedStyle(e).perspective),
    preserve3d: p3d.length,
    preserve3dSel: p3d.slice(0,8).map(e => (e.tagName+'.'+[...e.classList].join('.')).slice(0,60)),
    matrix3d: m3d.length,
    running: anim.length,
    runningNames: [...new Set(anim.map(e => getComputedStyle(e).animationName))].slice(0,12),
  });
})()`;

async function snap(label, pageUrl, action) {
  await send('Page.navigate', { url: pageUrl });
  await new Promise(r => setTimeout(r, 4500));
  if (action) { await send('Runtime.evaluate', { expression: action }); await new Promise(r => setTimeout(r, 1800)); }
  const r = await send('Runtime.evaluate', { expression: COUNT, returnByValue: true });
  const v = JSON.parse(r.result.result.value);
  console.log(`\n### ${label}  (${pageUrl})`);
  console.log(`  元素 ${v.total} / perspective 容器 ${v.perspective} / preserve-3d ${v.preserve3d} / matrix3d ${v.matrix3d} / 跑動畫 ${v.running}`);
  if (v.perspectiveSel.length) { console.log('  perspective 落在：'); v.perspectiveSel.forEach(s => console.log('    ', s)); }
  if (v.preserve3dSel.length) { console.log('  preserve-3d 落在：'); v.preserve3dSel.forEach(s => console.log('    ', s)); }
  if (v.runningNames.length) console.log('  正在跑的動畫：', v.runningNames.join(', '));
  return v;
}

await snap('首頁 靜止', 'https://api.example.com/');
await snap('首頁 開選單', 'https://api.example.com/', `document.body.classList.add('main-nav-visible')`);
await snap('/play/basic 靜止', 'https://api.example.com/play/basic');
await snap('/play/basic 點 3D 分類', 'https://api.example.com/play/basic',
  `(()=>{const a=[...document.querySelectorAll('a')].find(x=>/rotate|flip|3d/i.test(x.textContent));if(a){a.click();return a.textContent}return 'no-target'})()`);

ws.close(); cleanup(); process.exit(0);
