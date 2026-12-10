#!/usr/bin/env node
/* _cl-claims-2026-11-10.mjs — cutout-lift 的主張驗證（開真瀏覽器量 examples/ui-kit.html）
 *
 * 主張（README「四條紅線」與機制表逐條對應）：
 *  ① 1280 寬：PNG／DOM 兩個 .cl-cutout 的 computed filter 含 drop-shadow，box-shadow none，background 透明
 *  ② 剪影有效：PNG 圖的「透明角落」（圖框右上，照片卡外、選單上方）在 drop-shadow 下不變暗；
 *     換成同參數 box-shadow 會變暗（＝ box-shadow 會畫出方影，這就是 drop-shadow 存在的理由）
 *  ③ 剪影外有影子：選單層正下方（剪影外）drop-shadow 比 none 暗
 *  ④ 子層無影子：.cl-cutout 內所有後代 computed filter none 且 box-shadow none
 *  ⑤ firm／soft：PNG 的 --firm 在 1280 是 rgba(0,0,0,.3)、DOM 版是 .1
 *  ⑥ 斷點：390 寬 filter none；900 寬 firm 降成 .1；1280 回 .3
 *  ⑦ 反白 plank 裡 filter none
 *  ⑧ 對照區：box-shadow 格的透明角落比 ✅ 格暗；每層各一道格的「對話框壓在照片上」那條比 ✅ 格暗
 *  ⑨ forced-colors：.cl-cutout filter none
 *  ⑩ reduced-motion：.cl-rise 的 transform none
 *  ⑪ 色 token：--cl-accent #0061FE、--cl-paper #F7F5F2、--cl-ink #1E1919 與 capture colorVars 一致
 * 用法：node scripts/_cl-claims-2026-11-10.mjs [bundle]   （預設 cutout-lift；負向控制會傳 _tmp- 副本）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = process.argv[2] || 'cutout-lift';
const KIT = 'file://' + path.join(ROOT, 'bundles', BUNDLE, 'examples', 'ui-kit.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-clc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };

const results = [];
const claim = (n, ok, detail) => { results.push({ n, ok }); console.log(`${ok ? '✓' : '✗'} ${n}  ${detail}`); };

async function load(width, extra = {}) {
  await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: extra.forced ? 'active' : 'none' }, { name: 'prefers-reduced-motion', value: extra.reduced ? 'reduce' : 'no-preference' }] });
  await send('Page.navigate', { url: KIT });
  await sleep(1200);
  await ev(`document.fonts ? document.fonts.ready.then(() => 1) : 1`);
  await ev(`Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })))`);
}
const cs = (sel, prop) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return e ? getComputedStyle(e)[${JSON.stringify(prop)}] : '∅'; })()`);

/* 量某個矩形區域的平均亮度（截圖 → canvas）*/
async function lum(rect) {
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { ...rect, scale: 1 }, captureBeyondViewport: true });
  const b64 = shot.result.data;
  return ev(`(async () => { const im = new Image(); await new Promise(r => { im.onload = r; im.src = 'data:image/png;base64,${b64}'; });
    const c = new OffscreenCanvas(im.width, im.height); const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, im.width, im.height).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += 0.2126*d[k] + 0.7152*d[k+1] + 0.0722*d[k+2];
    return s / (d.length / 4); })()`);
}
const rectOf = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const b = e.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; })()`);
const setStyle = (sel, css) => ev(`(() => { document.querySelectorAll(${JSON.stringify(sel)}).forEach(e => e.setAttribute('style', ${JSON.stringify(css)})); return 1; })()`);

// ── 1280 ──
await load(1280);
for (const p of ['png-cutout', 'dom-cutout']) {
  const sel = `[data-cl-probe="${p}"]`;
  const f = await cs(sel, 'filter'), bs = await cs(sel, 'boxShadow'), bg = await cs(sel, 'backgroundColor');
  claim(`①${p}`, f.includes('drop-shadow') && bs === 'none' && bg === 'rgba(0, 0, 0, 0)', `filter=${f} box=${bs} bg=${bg}`);
}

// ② ③ PNG：stack.png 的幾何（原圖 1200×1000）—— 右上角 (680..1200, 0..300) 全透明；選單底 y=860，x 760..1160
const pr = await rectOf('[data-cl-probe="png-cutout"] img');
const k = pr.w / 1200;
// 🔴 第一版量「圖框內」的透明角落 ⇒ box-shadow 也不會畫進框內（只畫在 border box 外），量不出差別。
//    方影出現的地方是**圖框外緣、緊鄰透明區**：右緣外 2–16px、上段（那一段圖是透明的，drop-shadow 無源）
const corner = { x: pr.x + pr.w + 2, y: pr.y + 120 * k, width: 14, height: 140 * k };      // 圖框右緣外、透明段旁
const below = { x: pr.x + 820 * k, y: pr.y + 875 * k, width: 280 * k, height: 18 };           // 選單層正下方（剪影外）
const L = {};
L.cornerDrop = await lum(corner); L.belowDrop = await lum(below);
await setStyle('[data-cl-probe="png-cutout"]', 'filter: none !important; box-shadow: 0 16px 32px rgb(0 0 0 / .3) !important');
L.cornerBox = await lum(corner);
await setStyle('[data-cl-probe="png-cutout"]', 'filter: none !important; box-shadow: none !important');
L.cornerNone = await lum(corner); L.belowNone = await lum(below);
await setStyle('[data-cl-probe="png-cutout"]', '');
claim('②透明角落', Math.abs(L.cornerDrop - L.cornerNone) < 1 && L.cornerNone - L.cornerBox > 3,
  `亮度 drop ${L.cornerDrop.toFixed(1)} / none ${L.cornerNone.toFixed(1)} / box ${L.cornerBox.toFixed(1)}`);
claim('③剪影外有影', L.belowNone - L.belowDrop > 3, `選單下方亮度 none ${L.belowNone.toFixed(1)} → drop ${L.belowDrop.toFixed(1)}`);

// ④ 子層（排除例頁的兩個錯誤對照組）
const kids = await ev(`[...document.querySelectorAll('.cl-cutout *')].filter(e => { const c = getComputedStyle(e); return c.filter !== 'none' || c.boxShadow !== 'none'; }).map(e => e.className || e.tagName).slice(0, 5)`);
claim('④子層無影', kids.length === 0, kids.length ? `有影子的後代：${kids.join(', ')}` : '全部 filter none／box-shadow none');

// ⑤
const fFirm = await cs('[data-cl-probe="png-cutout"]', 'filter'), fSoft = await cs('[data-cl-probe="dom-cutout"]', 'filter');
claim('⑤firm/soft', /0\.3\)/.test(fFirm) && /0\.1\)/.test(fSoft), `firm=${fFirm} | soft=${fSoft}`);

// ⑦
const fInv = await cs('[data-cl-probe="inverse-cutout"]', 'filter');
claim('⑦反白不投影', fInv === 'none', `filter=${fInv}`);

// ⑧ 對照區（第一版用 stack 內的相對座標 ⇒ 量到照片自己的影子邊、量錯東西；改成用實際層的 rect）
const rects = probe => ev(`(() => { const q = s => document.querySelector('[data-cl-probe="${probe}"] ' + s).getBoundingClientRect();
  const f = b => ({ l: b.left + scrollX, t: b.top + scrollY, r: b.right + scrollX, b: b.bottom + scrollY });
  return { stack: f(q('.cl-stack')), photo: f(q('.cl-stack__layer--photo')), dialog: f(q('.cl-stack__layer--dialog')) }; })()`);
const outRight = R => ({ x: R.stack.r + 2, y: R.photo.t + 4, width: 12, height: Math.max(8, R.dialog.t - R.photo.t - 8) });
const seam = R => ({ x: R.dialog.l - 14, y: R.dialog.t + 12, width: 12, height: Math.max(8, Math.min(R.photo.b, R.dialog.b) - R.dialog.t - 24) });
const Rg = await rects('good'), Rb = await rects('boxshadow'), Rp = await rects('perlayer');
const goodC = await lum(outRight(Rg)), boxC = await lum(outRight(Rb));
const goodS = await lum(seam(Rg)), perS = await lum(seam(Rp));
claim('⑧對照', goodC - boxC > 3 && goodS - perS > 3, `框外透明段旁 ✅${goodC.toFixed(1)} vs box ${boxC.toFixed(1)}；對話框左緣外（照片上）✅${goodS.toFixed(1)} vs 每層 ${perS.toFixed(1)}`);

// ⑪ token
const tok = await ev(`(() => { const s = getComputedStyle(document.documentElement); return ['--cl-accent','--cl-paper','--cl-ink'].map(v => s.getPropertyValue(v).trim().toUpperCase()); })()`);
const cap = JSON.parse(readFileSync(path.join(ROOT, 'systems', 'dropbox', 'draft.json'), 'utf8')).originalCssVariables.colorVars;
const want = [cap['--color__core__accent'], cap['--color__core__secondary'], cap['--color__core__primary']].map(x => x.toUpperCase());
claim('⑪token', JSON.stringify(tok) === JSON.stringify(want), `bundle ${tok.join(' ')} | capture ${want.join(' ')}`);

// ⑥ 斷點
await load(390);
const f390 = await cs('[data-cl-probe="png-cutout"]', 'filter');
await load(900);
const f900 = await cs('[data-cl-probe="png-cutout"]', 'filter');
claim('⑥斷點', f390 === 'none' && /0\.1\)/.test(f900) && /0\.3\)/.test(fFirm), `390=${f390} | 900=${f900} | 1280=${fFirm}`);

// ⑨ forced-colors
await load(1280, { forced: true });
const fF = await cs('[data-cl-probe="png-cutout"]', 'filter');
claim('⑨forced-colors', fF === 'none', `filter=${fF}`);

// ⑩ reduced-motion
await load(1280, { reduced: true });
const rm = await ev(`(() => { const e = document.createElement('div'); e.className = 'cl-rise'; document.body.append(e); const t = getComputedStyle(e).transform; e.remove(); return t; })()`);
await load(1280);
const rmNo = await ev(`(() => { const e = document.createElement('div'); e.className = 'cl-rise'; document.body.append(e); const t = getComputedStyle(e).transform; e.remove(); return t; })()`);
claim('⑩reduced-motion', rm === 'none' && rmNo !== 'none', `reduce=${rm} | 一般=${rmNo}`);

const pass = results.filter(r => r.ok).length;
console.log(`\n${pass}/${results.length}`);
// 負向控制讀這行（ASCII 序號；G-208：不要讓 shell 切多位元組的 ①）
const NUM = '①②③④⑤⑥⑦⑧⑨⑩⑪';
console.log('REDS=,' + [...new Set(results.filter(r => !r.ok).map(r => NUM.indexOf(r.n[0]) + 1))].join(',') + (results.some(r => !r.ok) ? ',' : ''));
kill(); process.exit(pass === results.length ? 0 : 1);
