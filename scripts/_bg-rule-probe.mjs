/**
 * _bg-rule-probe.mjs — 檢驗「body 不透明底優先，否則取捲動眾數」這條規則
 *
 * 前三版的結論（實測，非推測）：
 *   v1 三處全等   → 判定式把「量不到」當否定票，誤殺 innocent-drinks
 *   v2 眾數佔比   → longreads 100% 卻是 hero（分母只有 1），佔比不可靠
 *   v3 DOM 深度   → 5 站錯 2（innocent-drinks 取到 #CBE0A6、longreads 取到 hero）
 *
 * 本版要驗的規則：
 *   ① body 或 html 有**不透明**背景色 → 它就是頁面底色
 *   ② 否則捲動取樣，取出現次數最多的滿版底色
 *
 * 在前五站全對，但**必須先過反例**才能動 capture.mjs：
 *
 *   css-glass    capture.mjs 註解明寫「body 白色，但整片彩色漸層畫在上層 div
 *                → 以漸層為準」。若規則①無條件優先，這站會壞。
 *   terminal-shop 註解明寫「body 和 html 都是 transparent，底色畫在
 *                覆蓋滿版的子層 div 上」。這站是規則②的考題。
 *   snes-devlog  註解提到「深紫實色 + 極淡格線漸層疊加 → 以實色為準」
 *
 * ⚠ 只量不改。反例沒過就得修規則，不是修反例。
 */
import { spawn } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 反例優先，再加幾個目前判定正常的站當回歸 */
const SITES = {
  'css-glass': 'https://api.example.com/',
  'terminal-shop': 'https://api.example.com/',
  'snes-devlog': 'https://api.example.com/',
  kinfolk: 'https://api.example.com/',
  monocle: 'https://api.example.com/',
  vercel: 'https://vercel.com/',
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

  let best = null;
  let gradientLayer = null;
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) *
                 Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (area < vw * vh * 0.6) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    if (parseFloat(s.opacity) < 0.95) continue;
    const d = depthOf(el);
    const hasImg = s.backgroundImage && s.backgroundImage !== 'none';
    /* 分開記錄：實色候選 vs 漸層層（css-glass 的關鍵） */
    if (alphaOf(s.backgroundColor) >= 0.95) {
      if (!best || d < best.depth) best = { depth: d, srgb: srgb(s.backgroundColor), el: desc(el) };
    } else if (hasImg && /gradient/i.test(s.backgroundImage)) {
      if (!gradientLayer || d < gradientLayer.depth)
        gradientLayer = { depth: d, el: desc(el), img: s.backgroundImage.slice(0, 70) };
    }
  }
  const bs = getComputedStyle(document.body);
  const hs = getComputedStyle(document.documentElement);
  return JSON.stringify({
    y: Math.round(window.scrollY),
    solid: best,
    gradient: gradientLayer,
    bodyBg: bs.backgroundColor, bodyOpaque: alphaOf(bs.backgroundColor) >= 0.95 ? srgb(bs.backgroundColor) : null,
    bodyImg: bs.backgroundImage !== 'none' ? bs.backgroundImage.slice(0, 60) : null,
    htmlOpaque: alphaOf(hs.backgroundColor) >= 0.95 ? srgb(hs.backgroundColor) : null,
  });
})()
`;

const PORT = 9560 + Math.floor(Math.random() * 70);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', `--user-data-dir=/tmp/bg-rule-${PORT}`, 'about:blank',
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

const STEPS = 6;
for (const [slug, url] of Object.entries(SITES)) {
  await send('Page.navigate', { url });
  await sleep(6500);

  const rows = [];
  for (let i = 0; i < STEPS; i++) {
    const frac = i / (STEPS - 1);
    await evalJs(`window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * ${frac})); 1`);
    await sleep(i === 0 ? 600 : 1400);
    const v = await evalJs(MEASURE);
    if (v) rows.push(JSON.parse(v));
  }
  await evalJs(`window.scrollTo(0, 0); 1`);

  const bodyOpaque = rows.find(r => r.bodyOpaque)?.bodyOpaque || null;
  const htmlOpaque = rows.find(r => r.htmlOpaque)?.htmlOpaque || null;
  const solids = rows.filter(r => r.solid?.srgb).map(r => r.solid.srgb);
  const counts = {};
  for (const s of solids) counts[s] = (counts[s] || 0) + 1;
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const mode = ranked[0]?.[0] || null;
  const grad = rows.find(r => r.gradient)?.gradient || null;

  /* 套用待驗規則 */
  const ruleResult = bodyOpaque || htmlOpaque || mode;

  /* 目前 capture 存下來的值（比較基準） */
  const cf = `captures/${slug}/computed.json`;
  let current = null;
  if (existsSync(cf)) {
    const c = JSON.parse(readFileSync(cf, 'utf8')).colors || {};
    const eb = c.effectiveBackground || {};
    current = `${eb.color || eb.image?.slice(0, 40) || 'null'} (from ${eb.from})`;
  }

  console.log(`\n=== ${slug} ===`);
  console.log(`  body: ${rows[0]?.bodyBg}${rows[0]?.bodyImg ? '  +img ' + rows[0].bodyImg : ''}`);
  console.log(`  body不透明=${bodyOpaque || '無'}  html不透明=${htmlOpaque || '無'}`);
  console.log(`  實色候選分佈: ${ranked.map(([c, n]) => `${c}×${n}`).join('  ') || '（無）'}`);
  console.log(`  最淺漸層層: ${grad ? `${grad.el} depth=${grad.depth}  ${grad.img}` : '無'}`);
  console.log(`  ▶ 規則產出: ${ruleResult || 'null'}`);
  console.log(`  ▶ 目前 capture: ${current || '（無檔案）'}`);
}

sock.close(); chrome.kill();
