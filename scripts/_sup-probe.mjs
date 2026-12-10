/**
 * _sup-probe.mjs — 從凍結的 page.html 實測 supaste 的按鈕字級
 *
 * 為什麼要這支：capture 報全部按鈕都是 12px，但原站 CSS 裡
 * font-size:16px 出現 5 次、12px 只有 2 次。按鈕文字在
 * <p class="framer-text"> 裡且沒有自己的 font-size，是繼承來的。
 *
 * 🔴 量的是 captures/supaste/page.html（凍結版），不是線上網站 ——
 *    收藏策略 B：基準是那份 capture，不是現在的 supaste.app。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9300 + Math.floor(Math.random() * 90);

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--allow-file-access-from-files',
  `--user-data-dir=/tmp/sup-${PORT}`, 'about:blank',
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
await sleep(4000);

const out = await evalJs(`
(() => {
  const rows = [];
  /* 按鈕文字節點：Framer 把文字放在 p.framer-text，按鈕本體是外層 a/div */
  for (const p of document.querySelectorAll('p.framer-text')) {
    const t = (p.textContent || '').trim();
    if (!t || t.length > 30) continue;
    const s = getComputedStyle(p);
    const btn = p.closest('a, button, [role=button]');
    rows.push({
      text: t.slice(0, 24),
      inButton: !!btn,
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      lineHeight: s.lineHeight,
      family: s.fontFamily.split(',')[0].replace(/"/g, ''),
      color: s.color,
    });
  }
  /* 各級標題實測 */
  const heads = {};
  for (const tag of ['h1','h2','h3','h4','p']) {
    const els = [...document.querySelectorAll(tag)]
      .filter(e => e.offsetParent !== null && (e.textContent||'').trim());
    heads[tag] = els.slice(0, 3).map(e => {
      const s = getComputedStyle(e);
      return { fs: s.fontSize, lh: s.lineHeight, w: s.fontWeight,
               ff: s.fontFamily.split(',')[0].replace(/"/g,''),
               t: (e.textContent||'').trim().slice(0, 22) };
    });
  }
  return JSON.stringify({ rows: rows.slice(0, 14), heads });
})()
`);

const d = JSON.parse(out || '{}');
console.log('=== p.framer-text 實測（凍結版 page.html）===');
for (const r of (d.rows || [])) {
  console.log(`  ${r.inButton ? '[按鈕]' : '[文字]'} ${r.fontSize.padStart(7)} w=${r.fontWeight} lh=${r.lineHeight.padEnd(9)} ${r.family.padEnd(16)} "${r.text}"`);
}
console.log('\n=== 各級標題實測 ===');
for (const [tag, els] of Object.entries(d.heads || {})) {
  for (const e of els) {
    console.log(`  ${tag.padEnd(3)} ${e.fs.padStart(7)} lh=${e.lh.padEnd(9)} w=${e.w} ${e.ff.padEnd(16)} "${e.t}"`);
  }
}

sock.close(); chrome.kill();
