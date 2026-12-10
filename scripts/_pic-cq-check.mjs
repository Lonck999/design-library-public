/**
 * _pic-cq-check.mjs — 驗證核心主張：@container 真的在驅動版面切換（G-23）
 *
 * 前一版測 .key-value-group 得到 changed:false，但那是「測錯對象」——
 * 它雖有 container-type，卻沒有任何 @container 規則指向它。
 * 真正有規則的是 .hero__image 與 .banner-advert（具名 banner-advert）。
 *
 * 五支通用驗證器沒有一支會問「容器查詢是否真的生效」，所以自己寫。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--user-data-dir=/tmp/pic-cq', 'about:blank'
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
const send = (m, p = {}) => new Promise(res => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method: m, params: p })); });

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'https://api.example.com/' });
await sleep(6000);

const expr = `
(() => {
  const out = { hero: null, fluidAtWidths: [] };

  /* .hero__image 是 inline-size 容器，規則：(width >= 75vi) → 內部 img 隱藏。
     把容器放寬/縮窄，看 img 的 computed display 有沒有真的翻轉。 */
  const hero = document.querySelector('.hero__image');
  if (hero) {
    const img = hero.querySelector('img');
    const read = () => img ? getComputedStyle(img).display : null;
    const origW = getComputedStyle(hero).width;
    const rec = [];
    /* ⚠ 用 style.width 設不動：父層 grid 決定它的尺寸。
       改用 !important 並解除 grid 拉伸（justify-self）才真的改得動容器寬。
       規則是 (width >= 75vi)，1440 視窗下門檻為 1080px，所以要跨過它。 */
    hero.style.setProperty('justify-self', 'start', 'important');
    /* 父層是 flex（.hero__sidebar），flex item 的尺寸由 flex-basis 決定，
       只設 width 會被 flex 演算法蓋掉 —— 這是實測 parent.display=flex 後才知道的。 */
    hero.style.setProperty('flex', 'none', 'important');
    for (const w of ['300px', '700px', '1000px', '1100px', '1300px']) {
      hero.style.setProperty('width', w, 'important');
      hero.style.setProperty('flex-basis', w, 'important');
      hero.style.setProperty('max-width', 'none', 'important');
      void hero.offsetWidth;
      rec.push({ containerWidth: Math.round(hero.getBoundingClientRect().width), imgDisplay: read() });
    }
    hero.style.removeProperty('width');
    hero.style.removeProperty('flex');
    hero.style.removeProperty('flex-basis');
    hero.style.removeProperty('max-width');
    hero.style.removeProperty('justify-self');
    out.hero = { origW, rec,
      flipped: new Set(rec.map(r => r.imgDisplay)).size > 1 };
  }
  return out;
})()`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log('--- 容器查詢生效測試 ---');
console.log(JSON.stringify(r.result?.result?.value ?? r, null, 1));

/* 流體尺標：同一個 token 在不同視窗寬度下的實際 px */
for (const vw of [360, 768, 1024, 1440, 1920]) {
  await send('Emulation.setDeviceMetricsOverride', { width: vw, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(700);
  const q = await send('Runtime.evaluate', {
    expression: `(() => {
      const rs = getComputedStyle(document.documentElement);
      const px = n => { const d=document.createElement('div'); d.style.cssText='position:absolute;visibility:hidden;width:'+rs.getPropertyValue(n).trim();
        document.body.appendChild(d); const w=d.getBoundingClientRect().width; d.remove(); return +w.toFixed(2); };
      const h1 = document.querySelector('h1');
      return { vw: innerWidth,
        step0: px('--size-step-0'), step3: px('--size-step-3'), step6: px('--size-step-6'),
        spaceS: px('--space-s'), spaceXl: px('--space-xl'),
        h1Px: h1 ? +parseFloat(getComputedStyle(h1).fontSize).toFixed(2) : null };
    })()`, returnByValue: true
  });
  console.log(JSON.stringify(q.result?.result?.value));
}

sock.close(); chrome.kill();
process.exit(0);
