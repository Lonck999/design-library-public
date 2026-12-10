/**
 * _pic-overlay.mjs — 代替「用眼睛看 viewport.png」的程式化檢查（G-7 第 3 點）
 *
 * 本機沒有影像辨識工具，所以改成量：首屏有沒有 fixed/sticky 的大面積遮罩、
 * modal、cookie 橫幅、聊天機器人 —— 那些會污染按鈕/卡片樣本。
 * 另外量本 bundle 的核心主張：@container 是否真的驅動版面。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--user-data-dir=/tmp/pic-overlay', 'about:blank'
], { stdio: 'ignore' });
await sleep(1800);
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (m, p = {}) => new Promise(res => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method: m, params: p })); });

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'https://api.example.com/' });
await sleep(6000);

const expr = `
(() => {
  const out = { overlays: [], topOfScreen: [], containerEffect: {} };

  /* 1. fixed/sticky 大面積元素（遮罩/modal/chat 的形狀） */
  document.querySelectorAll('*').forEach(el => {
    const s = getComputedStyle(el);
    if (s.position !== 'fixed' && s.position !== 'sticky') return;
    const r = el.getBoundingClientRect();
    if (r.width * r.height < 8000) return;
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return;
    out.overlays.push({
      tag: el.tagName, cls: String(el.className||'').slice(0,50),
      pos: s.position, z: s.zIndex,
      rect: [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],
      coverPct: +((r.width*r.height)/(1440*900)*100).toFixed(1)
    });
  });

  /* 2. 首屏正中央實際被點到的是什麼（G-11 用過的手法） */
  [[720,450],[720,120],[720,800]].forEach(([x,y]) => {
    const el = document.elementFromPoint(x,y);
    out.topOfScreen.push({ at: x+','+y, tag: el?.tagName, cls: String(el?.className||'').slice(0,50) });
  });

  /* 3. 核心主張：@container 真的在驅動版面嗎？
        把具名容器變窄，看子元素的 computed 有沒有跟著換 */
  const probe = document.querySelector('.key-value-group');
  if (probe) {
    const kid = probe.querySelector('div,dt,dd');
    const before = { parentW: Math.round(probe.getBoundingClientRect().width),
                     kidDisplay: kid ? getComputedStyle(kid).display : null,
                     parentGrid: getComputedStyle(probe).gridTemplateColumns.slice(0,60) };
    probe.style.width = '260px';
    void probe.offsetWidth;
    const after = { parentW: Math.round(probe.getBoundingClientRect().width),
                    kidDisplay: kid ? getComputedStyle(kid).display : null,
                    parentGrid: getComputedStyle(probe).gridTemplateColumns.slice(0,60) };
    probe.style.width = '';
    out.containerEffect = { selector: '.key-value-group', before, after,
                            changed: JSON.stringify(before.parentGrid) !== JSON.stringify(after.parentGrid) };
  }

  /* 4. grid 的內在式欄位設定 */
  out.grids = [...document.querySelectorAll('.grid,.auto-grid,[class*=grid]')].slice(0,6).map(el => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return { cls: String(el.className).slice(0,40), display: s.display,
             cols: s.gridTemplateColumns.slice(0,70), gap: s.gap,
             w: Math.round(r.width) };
  });
  return out;
})()`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(JSON.stringify(r.result?.result?.value ?? r, null, 1));
sock.close(); chrome.kill();
process.exit(0);
