/**
 * _bg-depth-probe.mjs — 檢驗「DOM 深度」能否分辨 hero 與頁面底色
 *
 * 前兩版的結論：
 *   v1（三處全等）  判定式把「量不到」當成「量到不同值」，誤殺 innocent-drinks
 *   v2（眾數佔比）  codedex 通過，但 longreads 100% 卻是 hero、
 *                   neobrutalism 40% 卻是正解 —— 佔比不是可靠判準
 *
 * 本版要驗的假設：**頁面底色所在的元素，DOM 深度會比 hero 淺。**
 *   v2 的輸出留下線索：
 *     neobrutalism  首屏 main(depth 3) → 後段 section(depth 4)
 *     codedex       首屏 hero div(depth 5) → 後段 #product-features(depth 4)
 *
 * 同時記錄 body/html 的不透明底，檢驗第二個假設：
 *   **body 有不透明底時，它才是頁面底色**（codedex #020617、longreads #FFFFFF）
 *   ⚠ 但 css-glass 是反例（body 白，真正的底是子層漸層），所以不能無條件優先。
 *
 * ⚠ 只量不改。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SITES = {
  aeon: 'https://api.example.com/',
  'innocent-drinks': 'https://api.example.com/',
  neobrutalism: 'https://api.example.com/',
  codedex: 'https://api.example.com/',
  longreads: 'https://api.example.com/',
};

const MEASURE = `
(() => {
  const vw = window.innerWidth, vh = window.innerHeight;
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
  const depthOf = n => { let i = 0; while (n.parentElement) { i++; n = n.parentElement; } return i; };
  const desc = el => el.tagName.toLowerCase() +
    (el.id ? '#' + el.id : '') +
    (el.className && typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\\s+/)[0] : '');

  /* 這次收「所有」通過面積+不透明條件的候選，不只最淺的那個 ——
     要看深度分佈才能判斷假設成立與否 */
  const all = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) *
                 Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (area < vw * vh * 0.6) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    if (parseFloat(s.opacity) < 0.95) continue;
    if (alphaOf(s.backgroundColor) < 0.95) continue;
    all.push({ depth: depthOf(el), srgb: srgb(s.backgroundColor), el: desc(el),
               h: Math.round(r.height), pos: s.position });
  }
  all.sort((a, b) => a.depth - b.depth);
  const bs = getComputedStyle(document.body);
  const hs = getComputedStyle(document.documentElement);
  return JSON.stringify({
    y: Math.round(window.scrollY),
    shallowest: all[0] || null,
    count: all.length,
    bodyOpaque: alphaOf(bs.backgroundColor) >= 0.95 ? srgb(bs.backgroundColor) : null,
    htmlOpaque: alphaOf(hs.backgroundColor) >= 0.95 ? srgb(hs.backgroundColor) : null,
  });
})()
`;

const PORT = 9640 + Math.floor(Math.random() * 90);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', `--user-data-dir=/tmp/bg-depth-${PORT}`, 'about:blank',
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
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

const STEPS = 7;
for (const [slug, url] of Object.entries(SITES)) {
  await send('Page.navigate', { url });
  await sleep(6500);

  const rows = [];
  for (let i = 0; i < STEPS; i++) {
    const frac = i / (STEPS - 1);
    await evalJs(`window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * ${frac})); 1`);
    await sleep(i === 0 ? 600 : 1500);
    const v = await evalJs(MEASURE);
    if (v) rows.push(JSON.parse(v));
  }
  await evalJs(`window.scrollTo(0, 0); 1`);

  console.log(`\n=== ${slug} ===`);
  const bo = rows.find(r => r.bodyOpaque)?.bodyOpaque;
  const ho = rows.find(r => r.htmlOpaque)?.htmlOpaque;
  console.log(`  body 不透明底 = ${bo || '無'}    html 不透明底 = ${ho || '無'}`);
  for (const r of rows) {
    const s = r.shallowest;
    console.log(`  y=${String(r.y).padStart(5)}  ` +
      (s ? `depth=${s.depth}  ${s.srgb}  ${s.el} (h=${s.h}${s.pos !== 'static' ? ', ' + s.pos : ''})  [共 ${r.count} 個候選]`
         : `（無候選）`));
  }
  // 最淺深度出現的顏色
  const byDepth = {};
  for (const r of rows) {
    const s = r.shallowest;
    if (!s) continue;
    if (!byDepth[s.depth]) byDepth[s.depth] = new Set();
    byDepth[s.depth].add(s.srgb);
  }
  const minD = Math.min(...Object.keys(byDepth).map(Number));
  if (isFinite(minD)) {
    console.log(`  → 最淺深度 ${minD} 出現的顏色: ${[...byDepth[minD]].join(', ')}`);
  }
}

sock.close(); chrome.kill();
