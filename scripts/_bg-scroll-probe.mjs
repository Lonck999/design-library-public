/**
 * _bg-scroll-probe.mjs — 驗證「捲到中段再量」能否分辨 hero 與頁面底色
 *
 * 起因（2026-09-09）：capture.mjs 用「候選高度 < 整頁 25% 就淘汰」
 * 擋掉 codedex 的滿版 hero，但同一條規則誤殺了 aeon /
 * innocent-drinks / neobrutalism 的**真頁面底色**（那些站頁面很長，
 * 底色元素只渲染首屏，高度自然不到 25%）。
 *
 * 待驗證的假設：
 *   hero          → 捲到中段後，覆蓋視窗的底色**會變**（codedex 天空 → 深藍黑）
 *   真頁面底色    → 捲到中段後，底色**不變**
 *
 * ⚠ 這支只量不改。假設沒被證實就不准動 capture.mjs。
 *   codedex 是回歸對象：修法若讓它的 hero 被當成底色，就是改壞了。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SITES = {
  // 被誤殺的三站（期望：中段底色 == 首屏候選色）
  aeon: 'https://api.example.com/',
  'innocent-drinks': 'https://api.example.com/',
  neobrutalism: 'https://api.example.com/',
  // 回歸對象（期望：中段底色 != 首屏 hero 色）
  codedex: 'https://api.example.com/',
  // 對照：頁面長但目前判定正常的站
  longreads: 'https://api.example.com/',
};

/* 量「此刻覆蓋視窗的最上層實色背景」——
   不套用高度過濾，純粹回報現在看到的是什麼 */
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
  const desc = el => el.tagName.toLowerCase() +
    (el.id ? '#' + el.id : '') +
    (el.className && typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\\s+/).slice(0,2).join('.') : '');
  const depthOf = n => { let i = 0; while (n.parentElement) { i++; n = n.parentElement; } return i; };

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
    if (!best || d < best.depth) {
      best = { depth: d, el: desc(el), raw: s.backgroundColor, srgb: srgb(s.backgroundColor),
               h: Math.round(r.height), pos: s.position };
    }
  }
  const hs = getComputedStyle(document.documentElement);
  const bs = getComputedStyle(document.body);
  return JSON.stringify({
    scrollY: Math.round(window.scrollY),
    pageH: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, vh),
    vh,
    winner: best,
    htmlBg: srgb(hs.backgroundColor), htmlAlpha: alphaOf(hs.backgroundColor),
    bodyBg: srgb(bs.backgroundColor), bodyAlpha: alphaOf(bs.backgroundColor),
  });
})()
`;

const PORT = 9820 + Math.floor(Math.random() * 100);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', `--user-data-dir=/tmp/bg-scroll-${PORT}`, 'about:blank',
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
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r.result?.result?.value;
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

const only = process.argv[2];
for (const [slug, url] of Object.entries(SITES)) {
  if (only && slug !== only) continue;
  await send('Page.navigate', { url });
  await sleep(7000);

  const top = JSON.parse(await evalJs(MEASURE) || '{}');
  // 捲到頁面中段，等 lazy load / 虛擬捲動渲染
  await evalJs(`window.scrollTo(0, Math.round(document.documentElement.scrollHeight * 0.5)); 1`);
  await sleep(3500);
  const mid = JSON.parse(await evalJs(MEASURE) || '{}');
  // 再捲到 80% 確認不是中段剛好也在某個 section 裡
  await evalJs(`window.scrollTo(0, Math.round(document.documentElement.scrollHeight * 0.8)); 1`);
  await sleep(3000);
  const deep = JSON.parse(await evalJs(MEASURE) || '{}');
  await evalJs(`window.scrollTo(0, 0); 1`);

  const c = x => x?.winner ? `${x.winner.srgb} (${x.winner.el}, h=${x.winner.h}, depth=${x.winner.depth})` : '（無候選）';
  console.log(`\n=== ${slug} ===  pageH=${top.pageH} vh=${top.vh}`);
  console.log(`  html=${top.htmlBg}(a=${top.htmlAlpha})  body=${top.bodyBg}(a=${top.bodyAlpha})`);
  console.log(`  首屏  scrollY=${top.scrollY}   ${c(top)}`);
  console.log(`  中段  scrollY=${mid.scrollY}   ${c(mid)}`);
  console.log(`  深部  scrollY=${deep.scrollY}   ${c(deep)}`);
  const sTop = top.winner?.srgb, sMid = mid.winner?.srgb, sDeep = deep.winner?.srgb;
  const stable = sTop && sTop === sMid && sMid === sDeep;
  console.log(`  → 三處底色${stable ? '一致 ⇒ 判定為頁面底色' : '不一致 ⇒ 首屏那個是 hero'}`);
}

sock.close(); chrome.kill();
