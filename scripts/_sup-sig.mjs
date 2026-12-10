/**
 * _sup-sig.mjs — 查 supaste 的五項「特徵 CSS」各自套在誰身上
 *
 * verify 報特徵 CSS 0/5（inset 陰影／box-shadow／hover／transform／漸層
 * 原站都有但 DESIGN.md 沒寫）。但 draft 的 interactionStates 全是
 * `a.framer-text:hover` 這種 Framer 樣板，keyframes 有 __framer-loading-spin
 * —— preflight 警告過的建置器污染。
 *
 * 🔴 補進 DESIGN.md 之前必須分清楚：
 *    ① 原站真實設計 → 寫進特徵 CSS
 *    ② Framer 建置器樣板 → 明寫排除理由（G-3）
 *    ③ 產品截圖裡的模擬介面 → 同上（那兩個對比警告就是這樣來的）
 *
 * 量的是凍結版 page.html。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9380 + Math.floor(Math.random() * 80);

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--allow-file-access-from-files',
  `--user-data-dir=/tmp/supsig-${PORT}`, 'about:blank',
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
  const desc = el => el.tagName.toLowerCase() +
    (el.className && typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\\s+/).slice(0,2).join('.') : '');
  const near = el => {
    /* 這個元素附近有什麼文字，用來判斷它是頁面本體還是產品截圖 */
    let n = el, hops = 0;
    while (n && hops < 4) {
      const t = (n.textContent || '').trim();
      if (t && t.length > 3) return t.slice(0, 40);
      n = n.parentElement; hops++;
    }
    return '(無文字)';
  };

  const shadows = [], grads = [], transforms = [];
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    if (s.boxShadow && s.boxShadow !== 'none') {
      shadows.push({ el: desc(el), v: s.boxShadow.slice(0, 60),
                     inset: s.boxShadow.includes('inset'),
                     w: Math.round(r.width), h: Math.round(r.height), near: near(el) });
    }
    if (s.backgroundImage && /gradient/i.test(s.backgroundImage)) {
      grads.push({ el: desc(el), v: s.backgroundImage.slice(0, 56),
                   w: Math.round(r.width), h: Math.round(r.height), near: near(el) });
    }
    if (s.transform && s.transform !== 'none' && s.transform.indexOf('matrix') === 0) {
      const inner = s.transform.slice(s.transform.indexOf('(')+1, s.transform.indexOf(')'));
      const m = inner.split(',').map(Number);
      if (m.length >= 6 && (Math.abs(m[4]) > 1 || Math.abs(m[5]) > 1 || m[0] !== 1)) {
        transforms.push({ el: desc(el), v: s.transform.slice(0, 44), near: near(el) });
      }
    }
  }
  return JSON.stringify({
    shadows: shadows.slice(0, 10),
    grads: grads.slice(0, 8),
    transforms: transforms.slice(0, 6),
    counts: { shadows: shadows.length, grads: grads.length, transforms: transforms.length },
  });
})()
`);

const d = JSON.parse(out || '{}');
console.log('數量：', JSON.stringify(d.counts));
console.log('\n=== box-shadow ===');
for (const s of d.shadows || []) {
  console.log(`  ${s.inset ? '[inset]' : '[     ]'} ${String(s.w).padStart(4)}x${String(s.h).padEnd(4)} ${s.el.padEnd(26)} ${s.v}`);
  console.log(`            附近文字：${s.near}`);
}
console.log('\n=== gradient ===');
for (const g of d.grads || []) {
  console.log(`  ${String(g.w).padStart(4)}x${String(g.h).padEnd(4)} ${g.el.padEnd(26)} ${g.v}`);
  console.log(`            附近文字：${g.near}`);
}
console.log('\n=== transform ===');
for (const t of d.transforms || []) {
  console.log(`  ${t.el.padEnd(26)} ${t.v}   附近：${t.near}`);
}

sock.close(); chrome.kill();
