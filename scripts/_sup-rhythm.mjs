/**
 * _sup-rhythm.mjs — 量 supaste 全頁的底色節奏
 *
 * 🔴 前情：我連錯兩次。
 *   ① 寫「整站只有黑與白」——漏掉漸層（不進 colors.backgrounds 統計）
 *   ② 提議 C 時說「首屏白底，往下捲才進入漸層」——截圖顯示
 *      首屏就是藍紫漸層滿版白字，襯線混排疊在上面。完全顛倒。
 *
 * 兩次都是拿統計數字腦補畫面。這支直接沿頁面高度取樣實際底色，
 * 產出「哪一段是漸層、哪一段是白」的節奏表。
 *
 * 量的是凍結版 page.html。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9450 + Math.floor(Math.random() * 60);

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--allow-file-access-from-files',
  `--user-data-dir=/tmp/suprh-${PORT}`, 'about:blank',
], { stdio: 'ignore' });
await sleep(2000);

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise(res => {
  const myId = ++id; pending.set(myId, res);
  sock.send(JSON.stringify({ id: myId, method, params }));
});
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  return r.result?.result?.value;
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',
  { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate',
  { url: 'file://~/AIAgent/design-library/captures/supaste/page.html' });
await sleep(4500);

const out = await evalJs(`
(() => {
  const pageH = document.documentElement.scrollHeight;
  const STEP = 400;
  const rows = [];
  for (let y = 0; y < pageH; y += STEP) {
    window.scrollTo(0, y);
    /* 🔴 必須用 elementsFromPoint（複數）——漸層底常是絕對定位的
       兄弟層墊在內容後面，不在 elementFromPoint 結果的祖先鏈上。
       第一版沿 parentElement 往上爬，爬到的是 body 白底，
       於是把藍紫漸層滿版的首屏報成「白底」。
       （與 verify.mjs origBg 那次「真正的底就在旁邊沒被用」同型） */
    const stack = document.elementsFromPoint(720, 450);
    let bg = null, grad = null;
    for (const node of stack) {
      if (node === document.documentElement || node === document.body) break;
      const s = getComputedStyle(node);
      const r = node.getBoundingClientRect();
      if (!grad && s.backgroundImage && /gradient/i.test(s.backgroundImage)
          && r.width > 600 && r.height > 200) { grad = s.backgroundImage.slice(0, 50); break; }
      const c = s.backgroundColor;
      if (!bg && c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent'
          && r.width > 600 && r.height > 100) { bg = c; break; }
    }
    /* 該處的文字色 */
    let ink = null;
    for (const p of document.querySelectorAll('p, h1, h2, h3')) {
      const r = p.getBoundingClientRect();
      if (r.top > 100 && r.top < 800 && (p.textContent||'').trim()) {
        ink = getComputedStyle(p).color; break;
      }
    }
    rows.push({ y, zone: grad ? 'gradient' : (bg || '(none)'), ink });
  }
  window.scrollTo(0, 0);
  return JSON.stringify({ pageH, rows });
})()
`);

const d = JSON.parse(out || '{}');
console.log(`全頁 ${d.pageH}px，每 400px 取樣一次\n`);
let prev = null, runStart = 0, runs = [];
for (const r of d.rows || []) {
  const kind = r.zone === 'gradient' ? '漸層'
             : /255, 255, 255/.test(r.zone) ? '白底'
             : /^\(none\)$/.test(r.zone) ? '（無）' : r.zone;
  if (kind !== prev) {
    if (prev !== null) runs.push({ kind: prev, from: runStart, to: r.y });
    prev = kind; runStart = r.y;
  }
}
if (prev !== null) runs.push({ kind: prev, from: runStart, to: d.pageH });

console.log('=== 底色節奏 ===');
for (const r of runs) {
  const h = r.to - r.from;
  const pct = ((h / d.pageH) * 100).toFixed(1);
  console.log(`  y=${String(r.from).padStart(6)}–${String(r.to).padEnd(6)} ${String(h).padStart(6)}px ${String(pct).padStart(5)}%  ${r.kind}`);
}

const tot = {};
for (const r of runs) tot[r.kind] = (tot[r.kind] || 0) + (r.to - r.from);
console.log('\n=== 合計 ===');
for (const [k, v] of Object.entries(tot).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${k.padEnd(8)} ${String(v).padStart(6)}px  ${((v / d.pageH) * 100).toFixed(1)}%`);
}

sock.close(); chrome.kill();
