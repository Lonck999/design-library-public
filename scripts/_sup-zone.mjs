/**
 * _sup-zone.mjs — 量 supaste 的白底區與漸層區各佔多少
 *
 * 起因：我第一版 DESIGN.md 寫「整站只有黑與白」，依據是
 * colors.backgrounds 的面積統計。但**漸層不進那份統計**
 * （README 第 250 行寫過，SNES 那次踩過），於是漏掉了
 * 1560x1403 的 #190096 → #0080FF 藍紫底 —— 比首屏還大。
 *
 * Lonck 選 C：兩者並列，識別度在「極簡白底 → 高飽和漸層」的反差。
 * 要寫進 DESIGN.md 之前得先量出那個反差是否真的成立：
 *   · 漸層出現在哪個捲動位置？（若在首屏就不是「往下捲才進入」）
 *   · 白底區與漸層區各佔全頁多少高度？
 *   · 漸層區裡的文字色是什麼？（決定 onGradient token）
 *
 * 量的是凍結版 page.html。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9210 + Math.floor(Math.random() * 70);

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--allow-file-access-from-files',
  `--user-data-dir=/tmp/supzone-${PORT}`, 'about:blank',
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
  const zones = [];
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el);
    if (!s.backgroundImage || !/gradient/i.test(s.backgroundImage)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 300 || r.height < 100) continue;   // 只看大面積色塊
    const top = Math.round(r.top + window.scrollY);
    zones.push({
      top, h: Math.round(r.height), w: Math.round(r.width),
      pct: +((r.height / pageH) * 100).toFixed(1),
      grad: s.backgroundImage.slice(0, 90),
      startsInFirstScreen: top < 900,
    });
  }
  zones.sort((a, b) => a.top - b.top);

  /* 漸層區裡的文字色 —— 決定 onGradient token */
  const inks = {};
  for (const z of zones) {
    for (const el of document.querySelectorAll('p, h1, h2, h3, h4')) {
      const r = el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      if (top < z.top || top > z.top + z.h) continue;
      const c = getComputedStyle(el).color;
      inks[c] = (inks[c] || 0) + 1;
    }
  }
  return JSON.stringify({ pageH, zones, inks });
})()
`);

const d = JSON.parse(out || '{}');
console.log(`全頁高度 ${d.pageH}px\n`);
console.log('=== 大面積漸層區（>=300x100）===');
let gradH = 0;
for (const z of d.zones || []) {
  gradH += z.h;
  console.log(`  y=${String(z.top).padStart(5)}  ${String(z.w).padStart(4)}x${String(z.h).padEnd(5)} ${String(z.pct).padStart(5)}%  ${z.startsInFirstScreen ? '首屏內' : '需捲動'}`);
  console.log(`         ${z.grad}`);
}
console.log(`\n漸層區合計高度 ${gradH}px（全頁 ${d.pageH}px 的 ${((gradH / d.pageH) * 100).toFixed(1)}%）`);
console.log('\n=== 漸層區內的文字色 ===');
for (const [c, n] of Object.entries(d.inks || {}).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${c.padEnd(24)} ${n} 個元素`);
}

sock.close(); chrome.kill();
