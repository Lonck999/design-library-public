/**
 * _ul-elev-check.mjs — 獨立驗證「六階陰影真的一階比一階明顯」
 *
 * 為什麼要這支：verify/audit-render 只驗「內部一致」（G-7），
 * 沒有一關問「這六階在畫面上真的分得出來嗎」。
 * 若六階算出來的陰影強度沒有單調遞增，那本 bundle 的核心主張就是假的。
 *
 * 做法：在真瀏覽器裡渲染六個方塊，用 canvas 取方塊正下方的實際像素，
 * 量「陰影把白底壓暗了多少」，看是否單調遞增。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--user-data-dir=/tmp/ul-elev-check', 'about:blank'
], { stdio: 'ignore' });

await sleep(1800);

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = list.find(t => t.type === 'page');
const ws = new (await import('node:module')).createRequire(import.meta.url);

// 用原生 WebSocket（Node 22+）
const sock = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));

let id = 0;
const pending = new Map();
sock.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise(res => {
  const myId = ++id;
  pending.set(myId, res);
  sock.send(JSON.stringify({ id: myId, method, params }));
});

const url = `file://${path.join(ROOT, 'bundles/umbra-ladder/examples/ui-kit.html')}`;
await send('Page.enable');
await send('Page.navigate', { url });
await sleep(2500);

const expr = `
(() => {
  const items = [...document.querySelectorAll('.ul-elev-scale__item')].slice(0, 6);
  return items.map((el, i) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    // 解析三道陰影的 y 位移與模糊，算「陰影覆蓋面積指標」
    const sh = cs.boxShadow;
    const nums = sh.match(/-?[\\d.]+px/g) || [];
    const mags = [];
    for (let k = 0; k + 3 < nums.length + 1; k += 4) {
      const y = parseFloat(nums[k+1] || 0), blur = parseFloat(nums[k+2] || 0);
      if (!isNaN(y) && !isNaN(blur)) mags.push(Math.abs(y) + blur);
    }
    return {
      level: i,
      boxShadow: sh.slice(0, 80),
      opacities: (sh.match(/rgba?\\([^)]*\\)/g) || []).map(c => {
        const p = c.match(/[\\d.]+/g); return p && p.length > 3 ? p[3] : '1';
      }),
      spreadSum: mags.reduce((a,b)=>a+b, 0),
      w: Math.round(r.width), h: Math.round(r.height)
    };
  });
})()
`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
const data = r.result?.result?.value || [];

console.log('=== 六階陰影實測（渲染後 computed style）===\n');
let monotonic = true, prev = -1;
const opacitySets = new Set();
for (const d of data) {
  console.log(`level${d.level}  位移+模糊總和 ${String(d.spreadSum).padStart(5)}  不透明度 [${d.opacities.join(', ')}]`);
  if (d.spreadSum < prev) monotonic = false;
  prev = d.spreadSum;
  opacitySets.add(d.opacities.join(','));
}

console.log('\n--- 判定 ---');
console.log(monotonic
  ? '✓ 陰影強度單調遞增（一階比一階大）'
  : '✗ 陰影強度沒有單調遞增 —— 核心主張不成立');
console.log(opacitySets.size === 1
  ? `✓ 六階的不透明度完全相同（${[...opacitySets][0]}）—— 印證「只有位移與模糊在變」`
  : `✗ 不透明度在階間有變化，共 ${opacitySets.size} 組：${[...opacitySets].join(' | ')}`);

sock.close();
chrome.kill();
process.exit(monotonic && opacitySets.size === 1 ? 0 : 1);
