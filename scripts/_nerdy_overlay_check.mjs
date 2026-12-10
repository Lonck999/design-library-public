/**
 * _nerdy_overlay_check.mjs — G-7 第 3 點的程式化替代
 *
 * 交付前要「打開 viewport.png 用眼睛看有沒有 modal / 遮罩 / 聊天機器人」。
 * cron 環境沒有眼睛，所以改成量：
 *   ① elementFromPoint 打 7 個點 —— 真的被點到的是什麼
 *   ② 列出所有 position:fixed 且覆蓋 >80%寬 / >60%高 的元素
 *   ③ <dialog open> 有沒有
 *
 * 零外部相依，照 repo 既有 CDP 寫法（見 _bg-modal-probe.mjs）。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL_ = process.argv[2] || 'https://api.example.com';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const MEASURE = `
(() => {
  const pts = [[720,120],[720,300],[720,450],[720,700],[200,450],[1240,450],[720,860]];
  const desc = el => {
    if (!el) return 'null';
    const c = el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className;
    return '<' + el.tagName.toLowerCase() + (c && typeof c === 'string' && c.trim() ? ' class="' + c.trim() + '"' : '') + '>';
  };
  const hits = pts.map(([x,y]) => x + ',' + y + ' → ' + desc(document.elementFromPoint(x,y)));
  const dialogs = [...document.querySelectorAll('dialog')].map(d => 'dialog#' + d.id + ' open=' + d.open);
  const bigFixed = [...document.querySelectorAll('body *')].filter(e => {
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return s.position === 'fixed' && r.width > innerWidth * 0.8 && r.height > innerHeight * 0.6
        && s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.1;
  }).map(e => desc(e) + ' z=' + getComputedStyle(e).zIndex);
  const iframes = [...document.querySelectorAll('iframe')].map(f => f.src || '(no src)');
  return JSON.stringify({
    title: document.title,
    htmlBg: getComputedStyle(document.documentElement).backgroundColor,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
    dataTheme: document.documentElement.dataset.theme || null,
    hits, dialogs, bigFixed, iframes: iframes.slice(0, 10),
  });
})()
`;

const PORT = 9770 + Math.floor(Math.random() * 90);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1440,900', '--no-first-run', `--user-data-dir=/tmp/nerdy-ov-${PORT}`, 'about:blank',
], { stdio: 'ignore' });
await sleep(2500);

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise(res => {
  const i = ++id; pending.set(i, res);
  sock.send(JSON.stringify({ id: i, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url: URL_ });
await sleep(6000);
const r = await send('Runtime.evaluate', { expression: MEASURE, returnByValue: true });
const v = JSON.parse(r.result.result.value);

console.log(`URL: ${URL_}`);
console.log(`title: ${v.title}`);
console.log(`html bg: ${v.htmlBg}  color-scheme: ${v.colorScheme}  data-theme: ${v.dataTheme}`);
console.log('\n--- elementFromPoint（真的被點到的東西）---');
v.hits.forEach(h => console.log('  ' + h));
console.log('\n--- position:fixed 且覆蓋 >80%×60% 的元素（遮罩候選）---');
console.log(v.bigFixed.length ? v.bigFixed.map(x => '  🔴 ' + x).join('\n') : '  ✅ 無');
console.log('\n--- <dialog> ---');
console.log(v.dialogs.length ? v.dialogs.map(x => '  ' + x).join('\n') : '  ✅ 無');
console.log('\n--- iframe（聊天機器人/第三方嵌入候選）---');
console.log(v.iframes.length ? v.iframes.map(x => '  ' + x).join('\n') : '  ✅ 無');

sock.close(); chrome.kill();
process.exit(0);
