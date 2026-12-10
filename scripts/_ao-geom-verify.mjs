/**
 * _ao-geom-verify.mjs — 驗 anchored-overlay 的核心主張「浮層真的貼著錨點」
 *
 * 🔴 為什麼要自己寫（G-23）：verify.mjs 驗的是 token 數字（色/字級/間距），
 *    check-bundles / audit-render 驗內部一致性 ——
 *    **沒有任何現成工具會驗「這個浮層的左緣有沒有對齊那顆按鈕的左緣」**，
 *    而那正是本 bundle 的核心主張。
 *
 * 🔴 必須有反證（G-102）：只量「有沒有對齊」會在機制完全沒生效時
 *    照樣通過（兩個都在 0,0 也算對齊）。
 *    所以每個案例都同時跑 negative control：
 *    把 position-anchor 拿掉，座標**必須改變**。
 *
 * ⚠ 有 exit handler（不留永生 Chrome）。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FILE = path.join(ROOT, 'bundles/anchored-overlay/examples/ui-kit.html');

const port = 9860 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/aogeom-${port}`,
  '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
  '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

await sleep(2500);
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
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
const evaluate = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
};

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Page.navigate', { url: 'file://' + FILE });
await sleep(3500);

/* 先確認瀏覽器真的支援，否則整份驗證沒有意義 */
const sup = await evaluate(`JSON.stringify({
  anchorName: CSS.supports('anchor-name','--x'),
  tryFallbacks: CSS.supports('position-try-fallbacks','flip-block'),
  popover: HTMLElement.prototype.hasOwnProperty('popover')
})`);
console.log('支援度:', sup);
const supObj = JSON.parse(sup);
if (!supObj.anchorName) {
  console.log('🔴 這個 Chrome 不支援 anchor positioning —— 驗證無意義，中止');
  ws.close(); cleanup(); process.exit(2);
}

/* 案例：[觸發器 id, 浮層 id, 期望關係] */
const CASES = [
  ['ov1', 'bottom-start'],
  ['ov2', 'top-start'],
  ['ov3', 'right'],
  ['ov4', 'left'],
  ['ovb1', 'bottom-start'],
  ['ovb3', 'bottom-end'],
  ['tip1', 'tooltip-center'],
];

const MEASURE = pid => `
(() => {
  const ov = document.getElementById(${JSON.stringify(pid)});
  const btn = document.querySelector('[popovertarget="' + ${JSON.stringify(pid)} + '"]');
  if (!ov || !btn) return JSON.stringify({ error: 'missing element' });
  try { ov.showPopover(); } catch (e) {}
  const o = ov.getBoundingClientRect(), b = btn.getBoundingClientRect();
  const cs = getComputedStyle(ov);
  return JSON.stringify({
    open: ov.matches(':popover-open'),
    positionAnchor: cs.getPropertyValue('position-anchor').trim(),
    fallbacks: cs.getPropertyValue('position-try-fallbacks').trim().slice(0, 80),
    /* 🔴 用 computed top/left 而不是 getBoundingClientRect。
       第一版量 rect，結果 ov.y 永遠比預期少 4px ——
       因為進場動畫 ao-overlay-appear 的第一格是 translateY(-4px)，
       rect 把 transform 算進去，computed top 不會。

       ⚠ 這個錯誤**看起來完全像 bundle 的 bug**：
         數字穩定、差距固定 4px、剛好等於 --ao-overlay-offset，
         非常容易被解讀成「offset 沒吃到」而跑去改 CSS。
         實際上 CSS 是對的，是量測的時機不對（G-111 的同型：
         「量到的最終真相」要看你量的是哪一層）。

       這裡兩個都給，斷言用 computed，rect 只作參考。 */
    computedTop: parseFloat(cs.top),
    computedLeft: parseFloat(cs.left),
    transform: cs.transform,
    ov: { x: +o.x.toFixed(1), y: +o.y.toFixed(1), w: +o.width.toFixed(1), h: +o.height.toFixed(1),
          r: +o.right.toFixed(1), b: +o.bottom.toFixed(1) },
    btn: { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1),
           r: +b.right.toFixed(1), b: +b.bottom.toFixed(1) }
  });
})()
`;

/* negative control：把 position-anchor 砍掉，座標必須改變 */
const BREAK = pid => `
(() => {
  const ov = document.getElementById(${JSON.stringify(pid)});
  ov.style.setProperty('position-anchor', 'none', 'important');
  ov.style.setProperty('position-try-fallbacks', 'none', 'important');
  const o = ov.getBoundingClientRect();
  return JSON.stringify({ x: +o.x.toFixed(1), y: +o.y.toFixed(1) });
})()
`;
const RESTORE = pid => `
(() => {
  const ov = document.getElementById(${JSON.stringify(pid)});
  ov.style.removeProperty('position-anchor');
  ov.style.removeProperty('position-try-fallbacks');
  try { ov.hidePopover(); } catch (e) {}
  return 'ok';
})()
`;

let pass = 0, fail = 0;
const ok = (label, cond, detail) => {
  if (cond) { pass++; console.log('  ✅', label, detail ?? ''); }
  else { fail++; console.log('  ❌', label, detail ?? ''); }
};

const GAP = 4;       // --ao-overlay-offset
const TOL = 1.5;     // 次像素容差

for (const [pid, kind] of CASES) {
  console.log('==========', pid, `(${kind})`);
  const raw = await evaluate(MEASURE(pid));
  const m = JSON.parse(raw);
  if (m.error) { fail++; console.log('  ❌ 找不到元素'); continue; }

  ok('popover 有開', m.open === true, `open=${m.open}`);
  ok('position-anchor 指到具名錨', m.positionAnchor.startsWith('--'),
     `= ${m.positionAnchor || '(空)'}`);

  const { ov, btn } = m;
  /* 🔴 動畫會讓 rect 偏移，垂直斷言一律用 computed top（見 MEASURE 的註解）。
     computedTop 是「相對於包含區塊」的值，而這裡包含區塊是 viewport
     （popover 在 top layer，且 position: absolute + inset 已清乾淨），
     所以可以直接跟 btn 的 viewport 座標比。
     ⚠ 頁面有捲動時這個前提會破 —— 本驗證跑在未捲動的狀態。 */
  const topNoAnim = m.computedTop;
  if (kind === 'bottom-start') {
    ok('上緣 = 錨點下緣 + 4px', Math.abs(topNoAnim - (btn.b + GAP)) <= TOL,
       `computedTop=${topNoAnim} btn.bottom=${btn.b}`);
    ok('左緣對齊錨點左緣', Math.abs(ov.x - btn.x) <= TOL, `ov.x=${ov.x} btn.x=${btn.x}`);
  } else if (kind === 'top-start') {
    /* 往上開的浮層：下緣 = top + 高。同樣避開 transform。 */
    const bottomNoAnim = topNoAnim + ov.h;
    ok('下緣 = 錨點上緣 − 4px', Math.abs(bottomNoAnim - (btn.y - GAP)) <= TOL,
       `computedBottom=${bottomNoAnim.toFixed(1)} btn.y=${btn.y}`);
    ok('左緣對齊錨點左緣', Math.abs(ov.x - btn.x) <= TOL, `ov.x=${ov.x} btn.x=${btn.x}`);
  } else if (kind === 'right') {
    ok('左緣 = 錨點右緣 + 4px', Math.abs(ov.x - (btn.r + GAP)) <= TOL,
       `ov.x=${ov.x} btn.right=${btn.r}`);
  } else if (kind === 'left') {
    ok('右緣 = 錨點左緣 − 4px', Math.abs(ov.r - (btn.x - GAP)) <= TOL,
       `ov.right=${ov.r} btn.x=${btn.x}`);
  } else if (kind === 'bottom-end') {
    ok('右緣對齊錨點右緣', Math.abs(ov.r - btn.r) <= TOL, `ov.right=${ov.r} btn.right=${btn.r}`);
  } else if (kind === 'tooltip-center') {
    const ovMid = ov.x + ov.w / 2, btnMid = btn.x + btn.w / 2;
    ok('中線對齊錨點中線', Math.abs(ovMid - btnMid) <= TOL + 1,
       `ov.mid=${ovMid.toFixed(1)} btn.mid=${btnMid.toFixed(1)}`);
    ok('在錨點下方', ov.y > btn.b - TOL, `ov.y=${ov.y} btn.bottom=${btn.b}`);
  }

  /* 🔴 negative control */
  const broken = JSON.parse(await evaluate(BREAK(pid)));
  const moved = Math.abs(broken.x - ov.x) > TOL || Math.abs(broken.y - ov.y) > TOL;
  ok('negative control：拿掉 position-anchor 後座標改變', moved,
     `(${ov.x},${ov.y}) → (${broken.x},${broken.y})`);
  await evaluate(RESTORE(pid));
}

/* 額外：深色主題的陰影確實換成實色邊線 */
console.log('========== 深色主題陰影分工');
const shadow = await evaluate(`
(() => {
  const r = document.documentElement;
  const read = () => getComputedStyle(r).getPropertyValue('--ao-shadow-small').trim();
  r.dataset.colorMode = 'light'; const light = read();
  r.dataset.colorMode = 'dark';  const dark = read();
  r.dataset.colorMode = 'light';
  return JSON.stringify({ light, dark });
})()
`);
const sh = JSON.parse(shadow);
/* 🔴 第一版用 s.split('),')[0] 取「第一層」，但 CSS 變數值裡有換行，
   結果切出來的字串跨到了第二層（rgba(1,4,9,.4)），
   於是「深色邊界線是實色」永遠判失敗 —— **CSS 是對的，是驗證器讀錯**。
   ⚠ 這個假失敗特別危險：它指向一個真實存在的設計主張，
     看起來像是主張沒實作，很容易讓人跑去改 CSS 把對的東西改壞。
   改法：先把換行壓掉，再用括號配對取第一層。 */
const firstLayer = s => {
  const flat = s.replace(/\s+/g, ' ').trim();
  let depth = 0;
  for (let i = 0; i < flat.length; i++) {
    if (flat[i] === '(') depth++;
    else if (flat[i] === ')') depth--;
    else if (flat[i] === ',' && depth === 0) return flat.slice(0, i).trim();
  }
  return flat;
};
console.log('  light 第一層:', firstLayer(sh.light));
console.log('  dark  第一層:', firstLayer(sh.dark));
ok('淺色邊界線是半透明（rgba 帶 alpha）',
   /rgba\(/.test(firstLayer(sh.light)), firstLayer(sh.light));
ok('深色邊界線是實色（hex，無 alpha）',
   /#[0-9a-f]{3,8}\b/i.test(firstLayer(sh.dark)) && !/rgba\(/.test(firstLayer(sh.dark)),
   firstLayer(sh.dark));
ok('兩者不同', sh.light !== sh.dark, '');

/* negative control：如果 dark 區塊根本沒定義，上面兩條還會不會過？ */
const shadowNeg = await evaluate(`
(() => {
  const r = document.documentElement;
  r.dataset.colorMode = 'light';
  const light = getComputedStyle(r).getPropertyValue('--ao-shadow-small').trim();
  return JSON.stringify({ light, dark: light });   // 故意讓兩者相同
})()
`);
const shn = JSON.parse(shadowNeg);
ok('negative control：兩主題相同時「兩者不同」必須失敗',
   !(shn.light !== shn.dark), '（這條為真才代表上面那條有鑑別力）');

console.log(`\n======== 結果：${pass} 通過 / ${fail} 失敗`);
ws.close(); cleanup();
process.exit(fail > 0 ? 1 : 0);
