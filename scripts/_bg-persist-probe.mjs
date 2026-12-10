/**
 * _bg-persist-probe.mjs — 量「滿版層的跨捲動持續性」
 *
 * 前四版的實測結論（全部是量出來的，不是推的）：
 *   v1 三處全等     判定式把「量不到」當否定票 → 誤殺 innocent-drinks
 *   v2 眾數佔比     longreads 100% 卻是 hero（分母=1）→ 佔比不可靠
 *   v3 DOM 深度     5 站錯 2 → 廢棄
 *   v4 body 優先    css-glass 證偽（body 白，真底是滿版漸層層）
 *
 * ⚠ v2 還有一個當時沒發現的問題：neobrutalism 的「眾數勝出」是
 *   #DCEBFE×2 vs #FFFFFF×2 **平手**，只因插入順序先到而贏。
 *   那不是判準成立，是擲硬幣。
 *
 * 本版要量的東西：**每個滿版層在多少個捲動位置持續存在**。
 * 待驗規則：
 *   ① 有跨捲動位置持續存在的滿版層（實色或漸層）→ 用它
 *   ② 否則 body/html 不透明底
 *   ③ 否則實色眾數（平手要明確標記，不可靠插入順序）
 *
 * 預期能同時解釋：
 *   longreads  hero 只在 y=0 出現 → ①排除 → ②拿到 #FFFFFF
 *   css-glass  漸層層若全程存在 → ①命中
 *   codedex    hero 只在 y=0 → ①排除 → ②拿到 #020617
 *
 * ⚠ 只量不改。持續性門檻要由資料決定，不可先訂再套。
 */
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 🔴 網址一律從 captures/<slug>/meta.json 讀，不可自己填。
      v4 時我編了 https://api.example.com/，實際來源是本機檔案，
      整站的量測結果作廢（G-63）。 */
const SLUGS = [
  'aeon', 'innocent-drinks', 'neobrutalism', 'codedex', 'longreads',
  'kinfolk', 'css-glass', 'terminal-shop', 'snes-devlog', 'monocle',
];

const urlOf = (slug) => {
  const m = JSON.parse(readFileSync(`captures/${slug}/meta.json`, 'utf8'));
  return m.finalUrl || m.sourceUrl;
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
  /* 用「標籤+第一個class+depth」當身分，讓同一個元素跨捲動位置可以對上 */
  const idOf = el => el.tagName.toLowerCase() +
    (el.className && typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\\s+/)[0] : '') + '@' + depthOf(el);

  const layers = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) *
                 Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (area < vw * vh * 0.6) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    if (parseFloat(s.opacity) < 0.95) continue;
    const hasGrad = s.backgroundImage && /gradient/i.test(s.backgroundImage);
    const solid = alphaOf(s.backgroundColor) >= 0.95;
    if (!solid && !hasGrad) continue;
    layers.push({
      id: idOf(el),
      depth: depthOf(el),
      kind: solid ? 'solid' : 'gradient',
      color: solid ? srgb(s.backgroundColor) : null,
      grad: hasGrad ? s.backgroundImage.slice(0, 80) : null,
      h: Math.round(r.height),
      pos: s.position,
    });
  }
  const bs = getComputedStyle(document.body);
  const hs = getComputedStyle(document.documentElement);
  return JSON.stringify({
    y: Math.round(window.scrollY),
    layers,
    bodyOpaque: alphaOf(bs.backgroundColor) >= 0.95 ? srgb(bs.backgroundColor) : null,
    htmlOpaque: alphaOf(hs.backgroundColor) >= 0.95 ? srgb(hs.backgroundColor) : null,
  });
})()
`;

const PORT = 9430 + Math.floor(Math.random() * 80);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--allow-file-access-from-files',
  `--user-data-dir=/tmp/bg-persist-${PORT}`, 'about:blank',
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
const OUT = {};
for (const slug of SLUGS) {
  const url = urlOf(slug);
  await send('Page.navigate', { url });
  await sleep(url.startsWith('file:') ? 2500 : 6500);

  const rows = [];
  for (let i = 0; i < STEPS; i++) {
    const frac = i / (STEPS - 1);
    await evalJs(`window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * ${frac})); 1`);
    await sleep(i === 0 ? 500 : 1400);
    const v = await evalJs(MEASURE);
    if (v) rows.push(JSON.parse(v));
  }
  await evalJs(`window.scrollTo(0, 0); 1`);

  /* 統計每個「層身分」出現在幾個捲動位置 */
  const seen = new Map();
  for (const r of rows) for (const L of (r.layers || [])) {
    if (!seen.has(L.id)) seen.set(L.id, { ...L, n: 0 });
    seen.get(L.id).n++;
  }
  const ranked = [...seen.values()].sort((a, b) => b.n - a.n || a.depth - b.depth);
  const bodyOpaque = rows.find(r => r.bodyOpaque)?.bodyOpaque || null;
  const htmlOpaque = rows.find(r => r.htmlOpaque)?.htmlOpaque || null;

  const cf = `captures/${slug}/computed.json`;
  let current = '（無檔案）';
  if (existsSync(cf)) {
    const c = JSON.parse(readFileSync(cf, 'utf8')).colors || {};
    const eb = c.effectiveBackground || {};
    current = `${eb.color || (eb.image ? eb.image.slice(0, 44) : 'null')}  from ${eb.from}`;
  }

  console.log(`\n=== ${slug} ===  (${STEPS} 個捲動位置)`);
  console.log(`  body不透明=${bodyOpaque || '無'}  html不透明=${htmlOpaque || '無'}`);
  for (const L of ranked.slice(0, 5)) {
    const what = L.kind === 'solid' ? L.color : `gradient ${L.grad?.slice(0, 46)}`;
    console.log(`  ${String(L.n)}/${STEPS}  d=${L.depth}  ${L.id.padEnd(30)} ${what}`);
  }
  console.log(`  ▶ 目前 capture: ${current}`);

  /* 🔴 量測結果一律存檔（2026-09-09）。
     前四版只印在 stdout，於是每換一個候選判準就要重跑整批瀏覽器
     （十站約 8 分鐘），而且 tail 還會截掉前面幾站。
     存成 JSON 之後，判準可以離線反覆評估，不必再碰網路。 */
  OUT[slug] = { steps: STEPS, bodyOpaque, htmlOpaque, layers: ranked, current };
}

writeFileSync('/tmp/bg-persist.json', JSON.stringify(OUT, null, 1));
console.log(`\n已存檔 /tmp/bg-persist.json（${Object.keys(OUT).length} 站）`);

sock.close(); chrome.kill();
