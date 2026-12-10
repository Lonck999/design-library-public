/**
 * _pic-observe.mjs — 觀察 piccalil.li 的 .promotion-card 與具名容器
 *
 * 為什麼要這支：capture 的 sampleHealth 報「卡片樣本只有 1 個」，
 * 依 G-7 必須停下來查清楚是「站上真的沒有卡片」還是「擷取器漏了」，
 * 不可直接往下做。G-11：先觀察，不要連續猜。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--user-data-dir=/tmp/pic-observe', 'about:blank'
], { stdio: 'ignore' });

await sleep(1800);
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = list.find(t => t.type === 'page');
const sock = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));

let id = 0;
const pending = new Map();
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
  const out = { cards: [], containers: [], cardLike: [] };

  document.querySelectorAll('.promotion-card').forEach(el => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    out.cards.push({
      cls: String(el.className).slice(0,60),
      size: Math.round(r.width)+'x'+Math.round(r.height),
      bg: s.backgroundColor, bTop: s.borderTopWidth, bLeft: s.borderLeftWidth,
      shadow: s.boxShadow.slice(0,60), radius: s.borderRadius,
      padding: s.padding, gap: s.gap, display: s.display,
      gridCols: s.gridTemplateColumns.slice(0,60)
    });
  });

  document.querySelectorAll('*').forEach(el => {
    const s = getComputedStyle(el);
    if (s.containerType && s.containerType !== 'normal') {
      const r = el.getBoundingClientRect();
      out.containers.push({
        tag: el.tagName, cls: String(el.className||'').slice(0,50),
        cType: s.containerType, cName: s.containerName,
        size: Math.round(r.width)+'x'+Math.round(r.height)
      });
    }
  });

  ['article','.card','.post','.tile','.panel'].forEach(sel => {
    out.cardLike.push({ sel, n: document.querySelectorAll(sel).length });
  });

  /* .post 是不是也是無邊框？分隔靠什麼？ */
  out.posts = [...document.querySelectorAll('.post')].slice(0,3).map(el => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return {
      cls: String(el.className).slice(0,50),
      size: Math.round(r.width)+'x'+Math.round(r.height),
      bg: s.backgroundColor, bTop: s.borderTopWidth, bBottom: s.borderBottomWidth,
      shadow: s.boxShadow.slice(0,40), padding: s.padding, gap: s.gap,
      display: s.display
    };
  });

  /* 流體尺標實測值（在 1440 寬） */
  const rs = getComputedStyle(document.documentElement);
  out.scale = {};
  for (let i = -2; i <= 9; i++) {
    const k = '--size-step-' + (i < 0 ? '-' + Math.abs(i) : i);
    const v = rs.getPropertyValue(k).trim();
    if (v) out.scale[k] = v;
  }
  out.spaceVars = {};
  ['3xs','2xs','xs','s','m','l','xl','2xl','3xl','4xl','5xl','gutter','regions'].forEach(n => {
    const v = rs.getPropertyValue('--space-' + n).trim();
    if (v) out.spaceVars['--space-' + n] = v;
  });

  return out;
})()`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(JSON.stringify(r.result?.result?.value ?? r, null, 1));

sock.close(); chrome.kill();
process.exit(0);
