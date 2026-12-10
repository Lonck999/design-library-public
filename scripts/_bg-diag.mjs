/**
 * _bg-diag.mjs — 診斷「capture 抓不到頁面底色」
 *
 * 起因（2026-09-09）：aeon / innocent-drinks / neobrutalism 三站的
 * computed.json 都是 bodyBackground: rgba(0,0,0,0)、
 * effectiveBackground.from: 'body(fallback)' —— capture 沒找到任何底色，
 * 於是 verify 的「頁面底色」回報 grade: n/a。
 *
 * capture.mjs 選底色的迴圈有一連串過濾條件（面積 60%、高度 25%、
 * opacity、transform、半透明…）。要知道是哪一條擋掉的，
 * 唯一可靠的方式是**把每個候選連同它落在哪一關一起印出來**。
 *
 * ⚠ 這支只讀不寫，不改任何 capture 資料。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SITES = {
  aeon: 'https://api.example.com/',
  'innocent-drinks': 'https://api.example.com/',
  neobrutalism: 'https://api.example.com/',
};

const EXPR = `
(() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const pageH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, vh);
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const srgb = css => {
    try {
      cx.clearRect(0,0,1,1); cx.fillStyle = '#000'; cx.fillStyle = css; cx.fillRect(0,0,1,1);
      const d = cx.getImageData(0,0,1,1).data;
      return '#' + [d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
    } catch (e) { return null; }
  };
  const alphaOf = c => {
    if (!c) return 0;
    const s = String(c).trim();
    if (s === 'transparent') return 0;
    if (s.slice(0,5).toLowerCase() === 'rgba(') {
      const p = s.slice(5, s.indexOf(')')).split(',');
      return p.length >= 4 ? parseFloat(p[3]) : 1;
    }
    return 1;
  };
  const desc = el => el.tagName.toLowerCase() +
    (el.id ? '#' + el.id : '') +
    (el.className && typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\\s+/).slice(0,2).join('.') : '');

  const hs = getComputedStyle(document.documentElement);
  const bs = getComputedStyle(document.body);
  const out = {
    pageH, vh, vw,
    html: { bg: hs.backgroundColor, srgb: srgb(hs.backgroundColor), alpha: alphaOf(hs.backgroundColor), img: hs.backgroundImage.slice(0,60) },
    body: { bg: bs.backgroundColor, srgb: srgb(bs.backgroundColor), alpha: alphaOf(bs.backgroundColor), img: bs.backgroundImage.slice(0,60) },
    candidates: [],
    rejected: [],
  };

  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) *
                 Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (area < vw * vh * 0.6) continue;          // 面積不足：量太多，不列
    const s = getComputedStyle(el);
    const hasImg = s.backgroundImage && s.backgroundImage !== 'none';
    const hasColorRaw = alphaOf(s.backgroundColor) >= 0.05;
    if (!hasColorRaw && !hasImg) continue;       // 完全沒背景：不列

    // 逐條複製 capture.mjs 的過濾條件，記下擋在哪一關
    let why = null;
    if (pageH > vh * 1.5 && s.position !== 'fixed' && s.position !== 'sticky' && r.height < pageH * 0.25)
      why = 'height<25%pageH (h=' + Math.round(r.height) + ' / pageH=' + pageH + ')';
    else if (s.display === 'none' || s.visibility === 'hidden') why = 'display/visibility';
    else if (parseFloat(s.opacity) < 0.95) why = 'opacity=' + s.opacity;
    else if (s.pointerEvents === 'none' && parseFloat(s.opacity) < 1) why = 'pointerEvents none';
    else if (hasColorRaw && !hasImg && alphaOf(s.backgroundColor) < 0.95) why = 'alpha=' + alphaOf(s.backgroundColor);

    const rec = {
      el: desc(el), pos: s.position,
      h: Math.round(r.height), opacity: s.opacity,
      bg: s.backgroundColor, srgb: srgb(s.backgroundColor),
      img: hasImg ? s.backgroundImage.slice(0,50) : null,
    };
    if (why) { rec.rejectedBy = why; out.rejected.push(rec); }
    else out.candidates.push(rec);
    if (out.rejected.length + out.candidates.length > 30) break;
  }
  return JSON.stringify(out);
})()
`;

const PORT = 9760 + Math.floor(Math.random() * 120);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', `--user-data-dir=/tmp/bg-diag-${PORT}`, 'about:blank',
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

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

const only = process.argv[2];
for (const [slug, url] of Object.entries(SITES)) {
  if (only && slug !== only) continue;
  await send('Page.navigate', { url });
  await sleep(7000);
  const r = await send('Runtime.evaluate', { expression: EXPR, returnByValue: true });
  const v = r.result?.result?.value;
  if (!v) { console.log(`\n=== ${slug} ===\n  ✗ 取值失敗`, JSON.stringify(r).slice(0, 200)); continue; }
  const d = JSON.parse(v);
  console.log(`\n=== ${slug} ===  (pageH=${d.pageH}, vh=${d.vh})`);
  console.log(`  html  bg=${d.html.bg}  → ${d.html.srgb}  alpha=${d.html.alpha}  img=${d.html.img}`);
  console.log(`  body  bg=${d.body.bg}  → ${d.body.srgb}  alpha=${d.body.alpha}  img=${d.body.img}`);
  console.log(`  通過所有過濾的候選: ${d.candidates.length}`);
  for (const c of d.candidates.slice(0, 5))
    console.log(`    ✓ ${c.el}  pos=${c.pos} h=${c.h} bg=${c.bg} → ${c.srgb}`);
  console.log(`  被擋掉的候選: ${d.rejected.length}`);
  for (const c of d.rejected.slice(0, 8))
    console.log(`    ✗ ${c.el}  bg=${c.bg} → ${c.srgb}  ⟵ ${c.rejectedBy}`);
}

sock.close(); chrome.kill();
