/**
 * _cc-btn-audit.mjs — G-7 防線：查 chriscoyier 為何只抽到 1 個按鈕
 *
 * capture 警告「原始碼有 7 個線索但只抽到 1 個」。
 * G-7 規定：停下來查，不要往下做，也不要用「大概是隱藏的」帶過。
 *
 * 逐個列出 page 上所有 <button> / [role=button] / .button，
 * 印出 computed 的可見性、尺寸、底色、內距、所在容器，
 * 好判斷「抽不到」是 bug（抓不到真按鈕）還是正確行為（它們本來就不是按鈕樣式）。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2] || 'https://api.example.com/';

const port = 9611 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/ccbtn-${port}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

let list = null;
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; }
  catch (e) { if (i === 29) { console.error('port 起不來:', e.message); cleanup(); process.exit(1); } }
}
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params) => new Promise(res => {
  const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params }));
});
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

const AUDIT = `
(() => {
  const out = [];
  const sel = 'button, [role=button], .button, input[type=submit], a.button';
  for (const el of document.querySelectorAll(sel)) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    out.push({
      tag: el.tagName.toLowerCase(),
      cls: (el.className || '').toString().slice(0, 46),
      text: (el.textContent || '').trim().slice(0, 22),
      w: Math.round(r.width), h: Math.round(r.height),
      vis: cs.visibility, disp: cs.display, op: cs.opacity,
      bg: cs.backgroundColor, color: cs.color,
      pad: cs.padding, radius: cs.borderRadius,
      fs: cs.fontSize, fw: cs.fontWeight,
      // 為什麼可能被跳過
      inPopover: !!el.closest('[popover]'),
      inDialog: !!el.closest('dialog'),
      inShadow: !!el.getRootNode().host,
      hidden: r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || cs.display === 'none',
    });
  }
  // 順便看 shadow DOM 裡有沒有藏按鈕
  const shadows = [];
  for (const el of document.querySelectorAll('*')) {
    if (el.shadowRoot) {
      const b = el.shadowRoot.querySelectorAll('button, [role=button]');
      if (b.length) shadows.push({ host: el.tagName.toLowerCase(), n: b.length });
    }
  }
  return JSON.stringify({ out, shadows,
    customTags: [...new Set([...document.querySelectorAll('*')]
      .map(e => e.tagName.toLowerCase()).filter(t => t.includes('-')))] });
})()`;

await send('Page.navigate', { url: URL_ });
await sleep(6000);
const r = JSON.parse((await send('Runtime.evaluate', { expression: AUDIT, returnByValue: true }))
  .result.result.value);

console.log(`自訂標籤: ${r.customTags.join(', ') || '（無）'}`);
console.log(`shadow DOM 裡的按鈕: ${r.shadows.length ? JSON.stringify(r.shadows) : '無'}`);
console.log(`\n符合按鈕選擇器的元素共 ${r.out.length} 個：\n`);
const hdr = ['#', 'tag', 'w×h', '可見', 'popover', 'dialog', 'bg', 'padding', 'radius', 'class / text'];
console.log(hdr.join(' | '));
r.out.forEach((b, i) => {
  console.log([
    String(i + 1).padStart(2),
    b.tag.padEnd(6),
    `${b.w}×${b.h}`.padEnd(8),
    b.hidden ? 'HIDDEN' : 'shown ',
    b.inPopover ? 'YES' : '-  ',
    b.inDialog ? 'YES' : '-  ',
    b.bg.padEnd(22),
    b.pad.padEnd(22),
    b.radius.padEnd(8),
    `${b.cls} :: ${b.text}`,
  ].join(' | '));
});

// 分群：把「長得一樣的」歸成同一種按鈕樣式
const groups = {};
for (const b of r.out) {
  if (b.hidden) continue;
  const k = `${b.bg}|${b.color}|${b.pad}|${b.radius}|${b.fs}|${b.fw}`;
  (groups[k] ||= []).push(b);
}
console.log(`\n可見按鈕的樣式分群：${Object.keys(groups).length} 種`);
for (const [k, v] of Object.entries(groups)) {
  console.log(`  [${v.length} 個] ${k}`);
  console.log(`        例：${v.map(x => x.cls.split(' ')[0] || x.tag).slice(0, 5).join(', ')}`);
}
cleanup();
process.exit(0);
