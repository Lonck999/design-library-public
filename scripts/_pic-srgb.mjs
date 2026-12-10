/**
 * _pic-srgb.mjs — 用 canvas 取真實 sRGB 像素，繞過 display-p3 解析缺陷
 *
 * 為什麼要這支：extract.mjs 對 piccalil.li 回報
 *   「主題 unknown／底色 null／文字 null／色票 2 個／純中性色設計」
 * 但 theme-modes.json 明明抓到 --color-primary:#f6d200（黃）與 #f63123（紅）。
 *
 * 根因是 KNOWN-ISSUES 仍 OPEN 的那條：色彩解析用正則抓數字，
 * 遇到 color(display-p3 0.96 0.82 0) 會壞掉（本站全站用 display-p3）。
 * 依 G-21：不要照著報錯改產出，先查原站到底是什麼顏色。
 *
 * 做法：讓瀏覽器自己做色彩空間轉換 —— canvas fillStyle + getImageData。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--user-data-dir=/tmp/pic-srgb', 'about:blank'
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
const send = (method, params = {}) => new Promise(res => {
  const myId = ++id; pending.set(myId, res);
  sock.send(JSON.stringify({ id: myId, method, params }));
});

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'https://api.example.com/' });
await sleep(6000);

const expr = `
(() => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const toHex = css => {
    cx.clearRect(0,0,1,1);
    cx.fillStyle = '#000';
    cx.fillStyle = css;
    cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data;
    return '#' + [d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('');
  };
  const lum = hex => {
    const c = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)
      .map(v => v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4));
    return 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2];
  };
  const ratio = (a,b) => { const l1=lum(a), l2=lum(b);
    return +(((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)).toFixed(2)); };

  const out = { converted: {}, elements: {}, contrast: {} };

  /* 1. 把 :root 變數逐一轉成 sRGB hex */
  const rs = getComputedStyle(document.documentElement);
  for (const name of ['--color-dark','--color-dark-glare','--color-dark-shade',
    '--color-light','--color-light-glare','--color-light-shade','--color-mid-shade',
    '--color-primary','--color-primary-glare','--color-primary-shade','--color-primary-pale',
    '--color-secondary','--color-secondary-glare','--color-secondary-shade']) {
    const v = rs.getPropertyValue(name).trim();
    if (v) out.converted[name] = { raw: v, srgb: toHex(v) };
  }

  /* 2. 實際元素的 computed 色 → sRGB */
  const grab = (sel, label) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const s = getComputedStyle(el);
    out.elements[label] = {
      sel,
      bg: toHex(s.backgroundColor), color: toHex(s.color),
      rawBg: s.backgroundColor.slice(0,50), rawColor: s.color.slice(0,50),
      border: s.borderTopWidth + ' ' + toHex(s.borderTopColor),
      padding: s.padding, radius: s.borderRadius,
      fontSize: s.fontSize, fontWeight: s.fontWeight,
      fontFamily: s.fontFamily.slice(0,60), letterSpacing: s.letterSpacing
    };
  };
  grab('body','body');
  grab('h1','h1');
  grab('h2','h2');
  grab('p','p');
  grab('a.button','buttonPrimary');
  grab('.button','buttonAny');
  grab('.badge','badge');
  grab('footer','footer');
  grab('.post','post');
  grab('code','code');

  /* 3. 關鍵對比 */
  const b = out.elements.body;
  if (b) {
    out.contrast['內文 on 頁面底'] = ratio(b.color, b.bg);
    if (out.converted['--color-primary'])
      out.contrast['深色文字 on 主色黃'] = ratio(out.converted['--color-dark'].srgb, out.converted['--color-primary'].srgb);
    if (out.converted['--color-secondary'])
      out.contrast['淺色文字 on 次色紅'] = ratio(out.converted['--color-light'].srgb, out.converted['--color-secondary'].srgb);
  }

  /* 4. 全站實際用到的背景色頻率（轉 sRGB 後） */
  const freq = {};
  document.querySelectorAll('*').forEach(el => {
    const s = getComputedStyle(el);
    if (s.backgroundColor && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(s.backgroundColor)) {
      const h = toHex(s.backgroundColor);
      freq[h] = (freq[h]||0)+1;
    }
  });
  out.bgFreq = Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,12);

  return out;
})()`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(JSON.stringify(r.result?.result?.value ?? r, null, 1));
sock.close(); chrome.kill();
process.exit(0);
