// 觀察：animista 的「頁面底色」到底是白還是 #DFDFDF
// verify 說原站頁面底色 #FFFFFF，但 computed.json 的面積權重 #DFDFDF 最大。
import { spawn } from 'node:child_process';
import http from 'node:http';
import { rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9500 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(join(tmpdir(), 'anim-bg-'));
const proc = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--window-size=1440,900', 'about:blank'],
  { stdio: 'ignore', detached: true });
const cleanup = () => { try { process.kill(-proc.pid, 'SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { cleanup(); process.exit(1); });
const getJSON = u => new Promise((res, rej) => http.get(u, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on('error', rej));
let t; for (let i = 0; i < 60; i++) { try { const l = await getJSON(`http://127.0.0.1:${PORT}/json/list`); t = l.find(x => x.type === 'page' && x.webSocketDebuggerUrl); if (t) break; } catch {} await new Promise(r => setTimeout(r, 300)); }
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (m, p = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
await send('Page.enable'); await send('Runtime.enable');

const FILE = 'file://~/AIAgent/design-library/captures/animista/page.html';
for (const [label, url] of [['離線快照', FILE], ['線上', 'https://api.example.com/']]) {
  await send('Page.navigate', { url });
  await new Promise(r => setTimeout(r, url.startsWith('file') ? 2500 : 5000));
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: `(() => {
    const gs = getComputedStyle;
    const out = {
      htmlBg: gs(document.documentElement).backgroundColor,
      bodyBg: gs(document.body).backgroundColor,
    };
    // 實際「看得到」的底色：對幾個取樣點做 elementFromPoint，往上找第一個非透明背景
    const probe = (x, y) => {
      let e = document.elementFromPoint(x, y);
      while (e) {
        const b = gs(e).backgroundColor;
        if (b && b !== 'transparent' && !/rgba\\(0, 0, 0, 0\\)/.test(b))
          return b + '  ← ' + (e.tagName + '.' + [...e.classList].join('.')).slice(0, 50);
        e = e.parentElement;
      }
      return 'none';
    };
    out.samples = [[20,20],[720,60],[20,450],[1400,450],[720,860]].map(([x,y]) => x+','+y+' → '+probe(x,y));
    // 最大面積元素的底色
    const areas = {};
    for (const e of document.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const b = gs(e).backgroundColor;
      if (!b || /rgba\\(0, 0, 0, 0\\)/.test(b)) continue;
      areas[b] = (areas[b] || 0) + r.width * r.height;
    }
    out.byArea = Object.entries(areas).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([c,a])=>c+'  '+Math.round(a));
    return JSON.stringify(out);
  })()` });
  const v = JSON.parse(r.result.result.value);
  console.log(`\n### ${label}`);
  console.log('  html bg:', v.htmlBg, '  body bg:', v.bodyBg);
  console.log('  取樣點：'); v.samples.forEach(s => console.log('    ', s));
  console.log('  依面積：'); v.byArea.forEach(s => console.log('    ', s));
}
ws.close(); cleanup(); process.exit(0);
