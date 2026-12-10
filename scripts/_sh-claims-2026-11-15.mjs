#!/usr/bin/env node
/* _sh-claims-2026-11-15.mjs — sticker-halo 主張驗證（真瀏覽器，開 bundles/<b>/examples/ui-kit.html）
 * 像素主張一律配反事實（G-212④）；顏色一律畫到 canvas 讀（G-212③）。
 *   ① 光暈寬＝字級 × 0.21（puffy）／× 0.1833（puff），390／1280 兩寬比值不變；且字級與寬度的 px 等於原站 _gs-orig.json 同寬實測（±0.15px）
 *   ② 元件 CSS 的 -webkit-text-stroke(-width) 只出現 var(--sh-halo-w*) 或 0，沒有 px／rem 字面值
 *   ③ 像素：兩層版的墨色像素 ≥ 無光暈版 0.9 倍（字形沒被吃）；naive 版 ≤ 0.6 倍（描邊吃進字）；兩層版外框每邊比無光暈版寬出 ≥ 0.07em
 *   ④ 像素：卡片 1 標題壓在圖上的那段，奶油像素 ≥ 8%；反事實卡（halo=off）同段 ≤ 1%
 *   ⑤ 無障礙：每個 .sh-puffy 底下的朗讀文字，可見文字恰好出現一次（::before 的 attr() 帶空替代文字）；heading 名稱＝可見文字
 *   ⑥ forced-colors: active 下 stroke-width 0、::before content none
 *   ⑦ 對比：三種墨色（::before 填色）vs 光暈（底層描邊色）≥ 4.5；按鈕字 vs 底 ≥ 4.5
 *      ⚠ 不拿底層「填色」當光暈：有 ::before 蓋著時底層填色畫面上看不到（11-15 負向控制 nolayer 實測），量它＝量錯東西
 *   ⑧ 元件 JS：data-text 恆等於可見文字；ink 給 'pink'／'#FF7BF5'／'cream' 會 throw
 * ⚠ 截圖 clip 一律加 scrollY（文件座標）；SH_DUMP=1 會把每塊量測區存到 /tmp/_tmp-sh-*.png 供目視
 * 最後一行 REDS=,n,n,（負向控制只讀這行）
 * 用法：node scripts/_sh-claims-2026-11-15.mjs [bundle]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const B = process.argv[2] || 'sticker-halo';
const BD = path.join(ROOT, 'bundles', B);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 140);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-shc-'));
let server;
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,1000', '--hide-scrollbars', '--force-device-scale-factor=1'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { server && server.close(); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

const results = [];
const claim = (n, ok, msg) => { results.push({ n, ok }); console.log(`${ok ? '✓' : '✗'} ${'①②③④⑤⑥⑦⑧'[n - 1]} ${msg}`); };

/* ⑧ 字串層 */
{
  const S = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const samples = ['Bubble Tea', 'a "q" & <b>', '膨膨字'];
  let mism = 0;
  for (const t of samples) { const h = S.Puffy({ text: t }); const dt = (h.match(/data-text="([^"]*)"/) || [])[1]; const vis = h.replace(/^<[^>]+>|<\/[^>]+>$/g, ''); if (dt !== vis) mism++; }
  let throws = 0; for (const k of ['pink', '#FF7BF5', 'cream']) { try { S.Puffy({ text: 'x', ink: k }); } catch { throws++; } }
  claim(8, mism === 0 && throws === 3, `data-text 與可見文字不一致 ${mism}/${samples.length}；非法 ink throw ${throws}/3`);
}
/* ② 字串層 */
{
  const css = readFileSync(path.join(BD, 'components/layout.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const all = [...css.matchAll(/-webkit-text-stroke(?:-width)?\s*:\s*([^;}]+)/g)].map(m => m[1].trim());
  const ok = /^(0|var\(--sh-halo-w(-puff)?\)(\s+var\(--sh-[\w-]+\))?)$/;
  const bad = all.filter(v => !ok.test(v));
  claim(2, all.length >= 4 && bad.length === 0, `描邊宣告 ${all.length} 處，不走 token 的 ${bad.length} 處 ${bad.slice(0, 3).join(' ｜ ')}`);
}

server = http.createServer((req, res) => {
  const p = path.join(BD, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(BD)) { res.writeHead(403); return res.end(); }
  try { const b = readFileSync(p); const ext = path.extname(p); res.writeHead(200, { 'content-type': { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' }[ext] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const HTTP = server.address().port;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };

await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('Accessibility.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
const URL = `http://127.0.0.1:${HTTP}/examples/ui-kit.html`;
const go = async w => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: 1000, deviceScaleFactor: 1, mobile: w < 600 }); await send('Page.navigate', { url: URL }); await sleep(1200); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const canon = `(s => { const k = document.createElement('canvas').getContext('2d'); k.fillStyle = s; return k.fillStyle; })`;

/* ① 光暈比例＋對原站 */
{
  const orig = JSON.parse(readFileSync(path.join(ROOT, 'captures/charm-puffy/_gs-orig.json'), 'utf8'));
  const rows = []; let ok = true;
  for (const w of [390, 1280]) {
    await go(w);
    const m = await ev(`(() => { const f = s => { const e = document.querySelector(s); const c = getComputedStyle(e); return [parseFloat(c.fontSize), parseFloat(c.webkitTextStrokeWidth)]; };
      return { puffy: f('#trio-halo .sh-puffy'), puff: f('#ink-violet .sh-puffy') }; })()`);
    const o = orig[w] || orig[String(w)]; const op = o.out.find(x => x.kind === 'puffy').base, od = o.out.find(x => x.kind === 'data-puff').base;
    const r1 = m.puffy[1] / m.puffy[0], r2 = m.puff[1] / m.puff[0];
    const near = (a, b) => Math.abs(a - b) <= 0.15;
    const okw = Math.abs(r1 - 0.21) < 0.003 && Math.abs(r2 - 0.1833) < 0.003 && near(m.puffy[0], op.fs) && near(m.puffy[1], op.sw) && near(m.puff[0], od.fs) && near(m.puff[1], od.sw);
    ok = ok && okw;
    rows.push(`@${w} puffy ${m.puffy[0]}/${m.puffy[1].toFixed(2)}（原站 ${op.fs}/${op.sw}）puff ${m.puff[0]}/${m.puff[1].toFixed(2)}（原站 ${od.fs}/${od.sw}）比值 ${r1.toFixed(4)}／${r2.toFixed(4)}`);
  }
  claim(1, ok, rows.join('；'));
}

await go(1280);
/* 截圖讀像素：回傳區域內「接近某色」的像素數，以及「不是最後一色（底）」的像素水平範圍 */
async function count(rect, colors, tol = 30) {
  /* 🔴 clip 是「文件座標」不是 viewport 座標（11-15 第一版漏加 scrollY：③ 剛好 scrollY=0 才對，④ 量到上方說明文字的白字 ⇒ 假綠）*/
  const sy = await ev('scrollY');
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: rect.x, y: rect.y + sy, width: rect.w, height: rect.h, scale: 1 } });
  if (process.env.SH_DUMP) { const { writeFileSync } = await import('node:fs'); writeFileSync(`/tmp/_tmp-sh-${rect.x}-${rect.y}.png`, Buffer.from(shot.result.data, 'base64')); console.log('dump', JSON.stringify(rect), await ev('scrollY')); }
  return ev(`new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, i.width, i.height).data; const cs = ${JSON.stringify(colors)}; const n = cs.map(() => 0); let x0 = 1e9, x1 = -1, tot = 0; const bg = cs[cs.length - 1];
    for (let p = 0; p < d.length; p += 4) { tot++; for (let k = 0; k < cs.length; k++) { const q = cs[k]; if (Math.hypot(d[p] - q[0], d[p + 1] - q[1], d[p + 2] - q[2]) < ${tol}) n[k]++; }
      const px = (p / 4) % i.width; if (Math.hypot(d[p] - bg[0], d[p + 1] - bg[1], d[p + 2] - bg[2]) > ${tol}) { if (px < x0) x0 = px; if (px > x1) x1 = px; } }
    r({ n, tot, x0, x1 }); }; i.src = 'data:image/png;base64,${shot.result.data}'; })`);
}
const rectOf = async sel => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), fs: parseFloat(getComputedStyle(e).fontSize) }; })()`);

/* ③ 字形沒被吃、外框長出來 */
{
  const C = await ev(`(() => { const cs = getComputedStyle(document.body); const t = ${canon}; return { ink: t(cs.getPropertyValue('--sh-page').trim()), halo: t(cs.getPropertyValue('--sh-cream').trim()), panel: t(cs.getPropertyValue('--sh-page-2').trim()) }; })()`);
  const cols = [hex(C.ink), hex(C.halo), hex(C.panel)];
  const out = {};
  for (const k of ['halo', 'naive', 'off']) {
    const r = await rectOf(`#trio-${k} .sh-puffy`); await sleep(150);
    const pad = Math.round(r.fs * 0.3);
    const box = { x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad };
    out[k] = { ...(await count(box, cols, 24)), fs: r.fs, pad };
  }
  const inkH = out.halo.n[0], inkN = out.naive.n[0], inkO = out.off.n[0];
  const grow = ((out.off.x0 - out.halo.x0) + (out.halo.x1 - out.off.x1)) / 2 / out.halo.fs;
  claim(3, inkO > 200 && inkH >= 0.9 * inkO && inkN <= 0.6 * inkO && out.halo.n[1] > 0.5 * inkO && grow >= 0.07,
    `墨色像素 兩層 ${inkH}／naive ${inkN}／無光暈 ${inkO}（比 ${(inkH / inkO).toFixed(2)}／${(inkN / inkO).toFixed(2)}）；兩層奶油 ${out.halo.n[1]}；外框每邊寬出 ${grow.toFixed(3)}em`);
}

/* ④ 卡片：光暈把圖挖開（只量標題壓在圖上的那一段） */
{
  const r = await ev(`(() => { const cards = [...document.querySelectorAll('#cards .sh-card')]; cards[0].scrollIntoView({ block: 'center' });
    return [0, 2].map(i => { const c = cards[i], t = c.querySelector('.sh-puffy'), a = c.querySelector('.sh-card__art'); const tr = t.getBoundingClientRect(), ar = a.getBoundingClientRect();
      const y1 = Math.min(tr.bottom, ar.bottom); return { x: Math.round(tr.x), y: Math.round(tr.y), w: Math.round(tr.width), h: Math.max(1, Math.round(y1 - tr.y)), over: y1 - tr.y }; }); })()`);
  await sleep(150);
  const cream = hex(await ev(`${canon}(getComputedStyle(document.body).getPropertyValue('--sh-cream').trim())`));
  const a = await count(r[0], [cream, [0, 0, 0]], 18), b = await count(r[1], [cream, [0, 0, 0]], 18);
  const pa = a.n[0] / a.tot, pb = b.n[0] / b.tot;
  claim(4, r[0].over > 8 && r[1].over > 8 && pa >= 0.08 && pb <= 0.01, `標題壓進圖 ${r[0].over.toFixed(0)}px／${r[1].over.toFixed(0)}px；該段奶油像素 卡1 ${(pa * 100).toFixed(1)}%、反事實卡 ${(pb * 100).toFixed(1)}%`);
}

/* ⑤ 無障礙：每個光暈字底下的 StaticText 合起來，可見文字只出現一次；heading 的名稱＝可見文字 */
{
  const full = (await send('Accessibility.getFullAXTree', {})).result.nodes;
  const byId = new Map(full.map(n => [n.nodeId, n]));
  const byBackend = new Map(full.filter(n => n.backendDOMNodeId).map(n => [n.backendDOMNodeId, n]));
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: '.sh-puffy' });
  const texts = n => { if (!n) return []; const own = n.role?.value === 'StaticText' ? [n.name?.value || ''] : []; return own.concat(...(n.childIds || []).map(c => texts(byId.get(c)))); };
  const bad = []; let n = 0;
  const hiddenIdx = await ev(`[...document.querySelectorAll('.sh-puffy')].map((e, i) => e.closest('[aria-hidden="true"]') ? i : -1).filter(i => i >= 0)`);
  let idx = -1;
  for (const id of q.result.nodeIds) {
    idx++; if (hiddenIdx.includes(idx)) continue;   /* 反事實示範整塊 aria-hidden，不念 */
    n++;
    const d = (await send('DOM.describeNode', { nodeId: id })).result.node;
    const t = (await send('DOM.getOuterHTML', { nodeId: id })).result.outerHTML.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    const ax = byBackend.get(d.backendNodeId);
    const joined = texts(ax).join('');
    const times = joined.split(t).length - 1;
    const headingOk = ax?.role?.value !== 'heading' || (ax.name?.value || '').trim() === t;
    if (times !== 1 || !headingOk) bad.push(`${t}→「${joined}」${ax?.role?.value === 'heading' ? '／name「' + ax.name?.value + '」' : ''}`);
  }
  claim(5, n >= 7 && bad.length === 0, `${n} 個光暈字（另 ${hiddenIdx.length} 個反事實示範 aria-hidden）；朗讀文字不是恰好一次的 ${bad.length} ${bad.slice(0, 2).join(' ｜ ')}`);
}

/* ⑥ forced-colors */
{
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] }); await sleep(300);
  const r = await ev(`(() => [...document.querySelectorAll('.sh-puffy')].map(e => [getComputedStyle(e).webkitTextStrokeWidth, getComputedStyle(e, '::before').content]))()`);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'none' }, { name: 'prefers-reduced-motion', value: 'reduce' }] }); await sleep(200);
  const bad = r.filter(([w, c]) => w !== '0px' || c !== 'none');
  claim(6, r.length >= 9 && bad.length === 0, `forced-colors 下 ${r.length} 個光暈字，描邊或墨色層沒關掉的 ${bad.length} ${JSON.stringify(bad.slice(0, 2))}`);
}

/* ⑦ 對比 */
{
  const r = await ev(`(() => { const t = s => { const k = document.createElement('canvas'); k.width = k.height = 1; const g = k.getContext('2d'); g.fillStyle = '#000'; g.fillStyle = s; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const L = c => { const v = c.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const cr = (a, b) => { const x = L(t(a)), y = L(t(b)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const o = {}; for (const id of ['ink-violet', 'ink-deep', 'ink-night']) { const e = document.querySelector('#' + id + ' .sh-puffy'); o[id] = cr(getComputedStyle(e, '::before').webkitTextFillColor, getComputedStyle(e).webkitTextStrokeColor); }
    const b = document.querySelector('.sh-btn'); o.btn = cr(getComputedStyle(b).color, getComputedStyle(b).backgroundColor); return o; })()`);
  const v = Object.values(r);
  claim(7, v.length === 4 && v.every(x => x >= 4.5), Object.entries(r).map(([k, x]) => `${k} ${x.toFixed(2)}`).join('；'));
}

const reds = results.filter(r => !r.ok).map(r => r.n).sort((a, b) => a - b);
console.log(`\n${results.length - reds.length}/${results.length}`);
console.log(`REDS=,${reds.join(',')}${reds.length ? ',' : ''}`);
sock.close(); kill(); process.exit(0);
