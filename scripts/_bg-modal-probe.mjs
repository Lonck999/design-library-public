/**
 * _bg-modal-probe.mjs — 多點取樣求「頁面主導底色」
 *
 * 前一版 _bg-scroll-probe.mjs 的假設是「首屏/中段/深部三處一致 = 頁面底色」，
 * 實測後有兩個問題：
 *   ① 判定式寫成 sTop===sMid && sMid===sDeep，中段「無候選」時
 *      整個判 false —— **把「量不到」當成「量到了不同的值」**。
 *      innocent-drinks 的首屏與深部其實都是 #FFFDF1，被誤判成不一致。
 *   ② 只取 3 點太少。neobrutalism 這種每個 section 換底色的設計，
 *      3 點抽到 3 個不同 section 是常態，不代表沒有主導色。
 *
 * 本版改為：等距取 9 個捲動位置，統計**出現次數最多的底色**（眾數），
 * 並回報覆蓋率。判準改成「主導色佔比」而非「三處全等」。
 *
 * 期望能同時滿足兩種案例：
 *   codedex   hero #157DD0 只在頂端出現一次 → 佔比低 → 不會被當成頁面底色
 *   aeon      #FFFFFF 全程出現              → 佔比高 → 正確判為頁面底色
 *
 * ⚠ 只量不改。假設沒被證實前不准動 capture.mjs。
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
  kinfolk: 'https://api.example.com/',
};

/* 期望值：前三站是「被誤殺的真底色」，後三站是回歸對象 */
const EXPECT = {
  aeon: '#FFFFFF（診斷腳本抓到的候選）',
  'innocent-drinks': '#FFFDF1',
  neobrutalism: '#DCEBFE（DESIGN.md 記的）',
  codedex: '#020617（真頁面底，非 hero #157DD0）',
  longreads: '（未知，對照組）',
  kinfolk: '（未知，對照組）',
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
    (el.className && typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\\s+/)[0] : '');

  /* 取「覆蓋視窗 >= 60% 且不透明」的最外層元素 —— 與 capture.mjs 同一組條件，
     但**不套用高度過濾**（那正是要驗證的東西） */
  let best = null;
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) *
                 Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (area < vw * vh * 0.6) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    if (parseFloat(s.opacity) < 0.95) continue;
    if (alphaOf(s.backgroundColor) < 0.95) continue;
    const d = depthOf(el);
    if (!best || d < best.depth) best = { depth: d, srgb: srgb(s.backgroundColor), el: desc(el) };
  }
  const bs = getComputedStyle(document.body);
  const hs = getComputedStyle(document.documentElement);
  return JSON.stringify({
    y: Math.round(window.scrollY),
    hit: best,
    bodyOpaque: alphaOf(bs.backgroundColor) >= 0.95 ? srgb(bs.backgroundColor) : null,
    htmlOpaque: alphaOf(hs.backgroundColor) >= 0.95 ? srgb(hs.backgroundColor) : null,
  });
})()
`;

const PORT = 9880 + Math.floor(Math.random() * 90);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', `--user-data-dir=/tmp/bg-modal-${PORT}`, 'about:blank',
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

const STEPS = 9;
const only = process.argv[2];

for (const [slug, url] of Object.entries(SITES)) {
  if (only && slug !== only) continue;
  await send('Page.navigate', { url });
  await sleep(6500);

  const samples = [];
  for (let i = 0; i < STEPS; i++) {
    const frac = i / (STEPS - 1);          // 0.0 … 1.0
    await evalJs(`window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * ${frac})); 1`);
    await sleep(i === 0 ? 600 : 1600);      // 給 lazy-load / 虛擬捲動時間
    const v = await evalJs(MEASURE);
    if (v) samples.push(JSON.parse(v));
  }
  await evalJs(`window.scrollTo(0, 0); 1`);

  const hits = samples.filter(s => s.hit?.srgb).map(s => s.hit.srgb);
  const counts = {};
  for (const h of hits) counts[h] = (counts[h] || 0) + 1;
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const [topColor, topN] = ranked[0] || [null, 0];
  const bodyOpaque = samples.find(s => s.bodyOpaque)?.bodyOpaque || null;
  const htmlOpaque = samples.find(s => s.htmlOpaque)?.htmlOpaque || null;

  console.log(`\n=== ${slug} ===  期望 ${EXPECT[slug]}`);
  console.log(`  取樣 ${samples.length} 點，其中有候選 ${hits.length} 點`);
  console.log(`  分佈: ${ranked.map(([c, n]) => `${c}×${n}`).join('  ') || '（無）'}`);
  console.log(`  body 不透明底: ${bodyOpaque || '無'}   html 不透明底: ${htmlOpaque || '無'}`);
  if (topColor) {
    const share = (topN / hits.length * 100).toFixed(0);
    console.log(`  → 主導色 ${topColor}  佔有候選點的 ${share}%（${topN}/${hits.length}）`);
  } else {
    console.log(`  → 全程無候選`);
  }
  console.log(`  逐點: ${samples.map(s => `${s.y}:${s.hit?.srgb || '—'}`).join(' ')}`);
}

sock.close(); chrome.kill();
