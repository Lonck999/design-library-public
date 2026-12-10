#!/usr/bin/env node
/* _rc-claims-2026-12-04.mjs — rim-cut（mask-ringed 第 1 份）主張腳本
 * 用法：node scripts/_rc-claims-2026-12-04.mjs [bundleDir]   預設 bundles/rim-cut；負向控制傳 scratch 副本
 * 輸出每條主張 ✓/✗ 與原始值；結尾 REDS=<逗號清單>（全綠印 REDS=none）；崩潰印 REDS=…,CRASH
 *
 * 集合從哪裡來（G-231 動作 1：成員資格不准讀自受測檔）：
 *   「環宿主」＝ examples/ui-kit.html 原始碼裡 class 含 rc-rim 的標籤數（夾具，不是受測的 CSS）；live querySelectorAll 只用來對數
 *   「常駐環」＝ 宿主中 class 不含 rc-rim--reveal／rc-rim--selected／rc-rim--faint／rc-rim--soft 的（一樣從 HTML 原始碼列）
 *   環寬預期值 ＝ 主張自己注入的值（R5），不是讀 rim.css
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const B = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/rim-cut'));
const URL0 = 'file://' + path.join(B, 'examples/ui-kit.html');
const reds = []; let n = 0;
const claim = (id, ok, msg) => { n++; console.log(`${ok ? '✓' : '✗'} ${id}  ${msg}`); if (!ok) reds.push(id); };
const fin = tag => { console.log(`\n${n - reds.length}/${n}  REDS=${reds.length ? reds.join(',') : 'none'}${tag || ''}`); };
process.on('uncaughtException', e => { console.log('CRASH', e && e.stack || e); fin(',CRASH'); kill(); process.exit(2); });

/* ── 原始碼層 ───────────────────────────────────────────── */
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const cssFiles = walk(B).filter(f => f.endsWith('.css'));
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const allCss = cssFiles.map(f => [path.relative(B, f), strip(readFileSync(f, 'utf8'))]);
const excl = allCss.flatMap(([f, s]) => (s.match(/(^|[;{\s])mask\s*:[^;}]*\bexclude\b/g) || []).map(() => f));
claim('R1a', excl.length === 1 && excl[0] === 'tokens/rim.css', `挖空遮罩（mask: … exclude）宣告數 ${excl.length}，位置 ${excl.join(' ') || '—'}（預期 1 條、在 tokens/rim.css）`);
const siteMask = allCss.filter(([f]) => f.startsWith('components/')).map(([f, s]) => (s.match(/mask/g) || []).length).reduce((a, b) => a + b, 0);
claim('R1b', siteMask === 0, `components/*.css 出現 mask 字樣 ${siteMask} 處（預期 0：元件不寫遮罩）`);
const js = readFileSync(path.join(B, 'components/components.bundle.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const jsTouch = (js.match(/rc-rim|setProperty|mask|style\./g) || []);
claim('R1c', jsTouch.length === 0, `components.bundle.js（去註解）碰環／寫樣式 ${jsTouch.length} 處 ${jsTouch.slice(0, 4).join(' ')}（預期 0：JS 只寫 aria）`);

const html = readFileSync(path.join(B, 'examples/ui-kit.html'), 'utf8');
const hostTags = [...html.matchAll(/<[a-z0-9]+\s[^>]*class="([^"]*\brc-rim\b[^"]*)"/g)].map(m => m[1]);
const steadyN = hostTags.filter(c => !/rc-rim--(reveal|selected|faint|soft)/.test(c)).length;
console.log(`   夾具：環宿主 ${hostTags.length}、常駐環 ${steadyN}（從 ui-kit.html 原始碼數）`);

/* ── 瀏覽器 ─────────────────────────────────────────────── */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-rcc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', '--force-color-profile=srgb'], { stdio: 'ignore' });
let closed = false; function kill() { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} }
process.on('exit', kill);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
async function load(w, h, mobile = false, media = []) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Emulation.setEmulatedMedia', { features: media });
  await send('Page.navigate', { url: URL0 }); await sleep(900); await ev('document.fonts.ready.then(() => 1)'); await sleep(200);
}

/* PNG 解碼（只支援 8-bit RGBA／RGB、非交錯 —— Chrome 截圖就是這種） */
function png(buf) {
  let p = 8, W, H, ct, idat = [];
  while (p < buf.length) { const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); ct = d[9]; } else if (type === 'IDAT') idat.push(d); p += 12 + len; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), out = Buffer.alloc(W * H * bpp), st = W * bpp;
  for (let y = 0; y < H; y++) { const f = raw[y * (st + 1)], row = raw.subarray(y * (st + 1) + 1, (y + 1) * (st + 1));
    for (let x = 0; x < st; x++) { const a = x >= bpp ? out[y * st + x - bpp] : 0, b = y ? out[(y - 1) * st + x] : 0, c = x >= bpp && y ? out[(y - 1) * st + x - bpp] : 0;
      let v = row[x]; if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * st + x] = v & 255; } }
  return { W, H, bpp, px: (x, y) => { const i = (y * W + x) * bpp; return [out[i], out[i + 1], out[i + 2]]; } };
}
const fullShot = async () => { const H = await ev('document.documentElement.scrollHeight'); const W = await ev('document.documentElement.clientWidth');
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } }); return png(Buffer.from(r.result.data, 'base64')); };

/* ── R2：每個宿主的環宣告 ─────────────────────────────────── */
await load(1280, 900);
const hosts = await ev(String.raw`[...document.querySelectorAll('.rc-rim')].map(e => { const h = getComputedStyle(e), b = getComputedStyle(e, '::before'); const r = e.getBoundingClientRect();
  return { cls: e.className, comp: b.maskComposite + '|' + b.webkitMaskComposite, clip: b.maskClip, pad: b.paddingTop, w: h.getPropertyValue('--rc-rim-w').trim(), hr: h.borderRadius, br: b.borderRadius,
    pe: b.pointerEvents, content: b.content, pos: h.position, op: b.opacity, x: r.x + scrollX, y: r.y + scrollY, wd: r.width, ht: r.height, bw: h.borderTopWidth }; })`);
claim('R2a', hosts.length === hostTags.length, `live .rc-rim ${hosts.length} ＝ 夾具原始碼 ${hostTags.length}`);
const bad2 = hosts.filter(h => !/exclude/.test(h.comp) || !/^content-box/.test(h.clip) || h.pad !== h.w || h.br !== h.hr || h.pe !== 'none' || h.content === 'none' || h.pos === 'static');
claim('R2b', hosts.length > 0 && bad2.length === 0, `環宣告不合格 ${bad2.length}/${hosts.length}` + (bad2.length ? '：' + bad2.slice(0, 3).map(h => `${h.cls.split(' ')[0]} comp=${h.comp} clip=${h.clip} pad=${h.pad}/w=${h.w} r=${h.br}/${h.hr} pe=${h.pe}`).join(' ｜ ') : '（exclude、content-box、padding＝--rc-rim-w、圓角＝宿主、pointer-events none）'));

// R2c：環的外緣 ＝ 宿主的外框（border-box）。宿主有框卻沒宣告 --rc-host-bw ⇒ 環縮在框內（第一次是 R3b 在 ghost 鈕上抓到的）
const bad2c = await ev(String.raw`[...document.querySelectorAll('.rc-rim')].filter(e => { const h = getComputedStyle(e), b = getComputedStyle(e, '::before'); return b.top !== (parseFloat(h.borderTopWidth) ? '-' + h.borderTopWidth : '0px'); }).map(e => e.className.split(' ')[0] + ' top=' + getComputedStyle(e, '::before').top + ' bw=' + getComputedStyle(e).borderTopWidth)`);
claim('R2c', bad2c.length === 0, `環外緣 ≠ 宿主外框 ${bad2c.length} ${bad2c.slice(0, 4).join(' ｜ ')}`);

/* ── R3：像素 —— 有環 vs 關環，差異只在環帶、中央與圓角外不變 ── */
const steady = hosts.filter(h => !/rc-rim--(reveal|selected|faint|soft)/.test(h.cls));
claim('R3a', steady.length === steadyN, `live 常駐環 ${steady.length} ＝ 夾具 ${steadyN}`);
const A = await fullShot();
await ev(`(() => { const s = document.createElement('style'); s.id = 'off'; s.textContent = '.rc-rim::before{display:none!important}'; document.head.append(s); })()`); await sleep(400);
const Bs = await fullShot();
await ev(`document.getElementById('off').remove()`); await sleep(200);
const dif = (x, y) => { const a = A.px(x, y), b = Bs.px(x, y); return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])); };
let edgeMiss = [], holeHit = [], cornerHit = [], measured = 0;
for (const h of steady) {
  const w = parseFloat(h.w), r = parseFloat(h.hr) || 0, X = Math.round(h.x), Y = Math.round(h.y), Wd = Math.floor(h.wd), Ht = Math.floor(h.ht);
  if (Y + Ht >= A.H || X + Wd >= A.W) continue; measured++;
  // 環帶：上緣正中 w 列內至少一格有差（白 .05～.15 疊在深底上，差 ≥ 3）
  let edge = 0; for (let dy = 0; dy < Math.max(1, w); dy++) for (let dx = -3; dx <= 3; dx++) edge = Math.max(edge, dif(X + (Wd >> 1) + dx, Y + dy));
  if (edge < 3) edgeMiss.push(`${h.cls.split(' ')[0]} Δ${edge}`);
  // 中央：內縮 r + w + 2 的矩形，取 9×9 網格，全部 Δ ≤ 1
  const ins = Math.ceil(r + w + 2); let hole = 0;
  if (Wd > 2 * ins + 2 && Ht > 2 * ins + 2) for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) hole = Math.max(hole, dif(X + ins + Math.round((Wd - 2 * ins - 1) * i / 8), Y + ins + Math.round((Ht - 2 * ins - 1) * j / 8)));
  if (hole > 1) holeHit.push(`${h.cls.split(' ')[0]} Δ${hole}`);
  // 圓角外：r ≥ 8 時，盒子左上角 (1,1) 在弧外，必須不變
  if (r >= 8) { const c = Math.max(dif(X + 1, Y + 1), dif(X + Wd - 2, Y + 1)); if (c > 1) cornerHit.push(`${h.cls.split(' ')[0]} r${r} Δ${c}`); }
}
claim('R3b', measured === steady.length && edgeMiss.length === 0, `環帶有畫出來：量 ${measured}/${steady.length}，沒畫 ${edgeMiss.length} ${edgeMiss.slice(0, 4).join(' ')}`);
claim('R3c', measured > 0 && holeHit.length === 0, `中央挖空：中央有被環蓋到 ${holeHit.length} ${holeHit.slice(0, 4).join(' ')}`);
claim('R3d', cornerHit.length === 0, `環跟著圓角：圓角外被畫到 ${cornerHit.length} ${cornerHit.slice(0, 4).join(' ')}`);

/* ── R4：狀態 ─────────────────────────────────────────────── */
const op = sel => ev(`getComputedStyle(document.querySelector(${JSON.stringify(sel)}), '::before').opacity`);
const tileRest = await op('.rc-tile');
const tileLine = await ev(`getComputedStyle(document.querySelector('.rc-tile')).borderTopColor`);
await ev(`document.querySelector('#tiles').scrollIntoView({block:'center'})`); await sleep(200);
const tb = await ev(`(() => { const r = document.querySelector('.rc-tile').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: tb.x, y: tb.y }); await sleep(700);
const tileHover = await op('.rc-tile');
const tileGeo = await ev(String.raw`(() => { const e = document.querySelector('.rc-tile'), h = getComputedStyle(e), b = getComputedStyle(e, '::before'); return { line: h.borderTopColor, inset: b.top, bw: h.borderTopWidth, bh: b.height, hh: e.getBoundingClientRect().height }; })()`);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 }); await sleep(700);
claim('R4a', tileRest === '0' && tileHover === '1' && tileGeo.line === 'rgba(0, 0, 0, 0)' && tileLine !== 'rgba(0, 0, 0, 0)',
  `故事格：平時環 ${tileRest}、hover 環 ${tileHover}；實心框 ${tileLine} → hover ${tileGeo.line}（預期 0→1、框變透明）`);
claim('R4b', tileGeo.inset === '-' + tileGeo.bw && Math.abs(parseFloat(tileGeo.bh) - tileGeo.hh) < .5, `故事格的環蓋到框外緣：::before top ${tileGeo.inset}（框 ${tileGeo.bw}）、環高 ${tileGeo.bh} ＝ 宿主外框高 ${tileGeo.hh}`);
// 鍵盤：Tab 走到第一個故事格
await ev(`document.querySelector('.rc-tile').previousElementSibling; document.querySelector('#widths-h').scrollIntoView(); document.activeElement && document.activeElement.blur(); (() => { const t = document.querySelectorAll('.rc-tile'); const prev = document.querySelector('#tiles-h'); prev.tabIndex = -1; prev.focus(); })()`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await sleep(700);
const kb = await ev(`(() => { const a = document.activeElement; return { tile: a.classList.contains('rc-tile'), op: getComputedStyle(a, '::before').opacity, fv: a.matches(':focus-visible') }; })()`);
claim('R4c', kb.tile && kb.fv && kb.op === '1', `鍵盤 Tab 到故事格：是格子 ${kb.tile}、:focus-visible ${kb.fv}、環 ${kb.op}`);
const tabs = async () => ev(`[...document.querySelectorAll('.rc-seg [role=tab]')].map(t => t.getAttribute('aria-selected') + ':' + getComputedStyle(t, '::before').opacity).join(' ')`);
const t0 = await tabs();
await ev(`document.querySelectorAll('.rc-seg [role=tab]')[1].click()`); await sleep(700);
const t1 = await tabs();
claim('R4d', t0 === 'true:0.2 false:0 false:0' && t1 === 'false:0 true:0.2 false:0', `分段切換：${t0} → 點第 2 格 → ${t1}（預期選中 .2、其他 0）`);
const opts = await ev(`[...document.querySelectorAll('[role=option]')].map(t => t.getAttribute('aria-selected') + ':' + getComputedStyle(t, '::before').opacity).join(' ')`);
claim('R4e', opts === 'true:0.09 false:0 false:0 false:0', `命令列表：${opts}（預期選中 .09 —— --rc-rim-on 在宿主上改、讀取端才解析）`);
// R4f：沒有狀態修飾類、只靠 --rc-rim-on 的宿主（公告膠囊 .rc-rim--soft）—— 這種宿主不會自己宣告 --rc-rim-alpha，
//      根上若預先解析了 --rc-rim-alpha 就會繼承到 1（負向控制 root-alpha 第一輪只有 R4e 在量，而 R4e 的宿主有 .rc-rim--selected 自己宣告 ⇒ 恆綠）
const pill = await ev(`getComputedStyle(document.querySelector('.rc-pill'), '::before').opacity`);
claim('R4f', pill === '0.2', `公告膠囊（.rc-rim--soft、無狀態修飾類）環的不透明度 ${pill}（預期 0.2）`);

/* ── R5：環寬單一來源 ─────────────────────────────────────── */
await ev(`(() => { const s = document.createElement('style'); s.textContent = ':root{--rc-rim-w:3px}'; document.head.append(s); })()`); await sleep(300);
const w5 = await ev(String.raw`[...document.querySelectorAll('.rc-rim')].filter(e => !e.matches('.rc-width')).map(e => getComputedStyle(e, '::before').paddingTop + '/' + (e.matches('.rc-tile') ? getComputedStyle(e).borderTopWidth : '-'))`);
const bad5 = w5.filter(v => !/^3px\/(3px|-)$/.test(v));
claim('R5', w5.length > 0 && bad5.length === 0, `根上改 --rc-rim-w: 3px ⇒ 非示範宿主 ${w5.length} 個環寬（＋故事格實心框）不是 3px 的 ${bad5.length} ${bad5.slice(0, 4).join(' ')}`);

/* ── R6：forced-colors ─────────────────────────────────────── */
await load(1280, 900, false, [{ name: 'forced-colors', value: 'active' }]);
const fc = await ev(String.raw`(() => { const hs = [...document.querySelectorAll('.rc-rim')]; return { mm: matchMedia('(forced-colors: active)').matches, n: hs.length,
  bad: hs.filter(e => { const h = getComputedStyle(e), b = getComputedStyle(e, '::before'); return b.display !== 'none' || h.outlineStyle !== 'solid' || h.outlineWidth !== h.getPropertyValue('--rc-rim-w').trim(); }).map(e => e.className.split(' ')[0]) }; })()`);
claim('R6', fc.mm && fc.n > 0 && fc.bad.length === 0, `forced-colors：模擬生效 ${fc.mm}；${fc.n} 個宿主中「環沒關或沒有系統色 outline」${fc.bad.length} ${fc.bad.slice(0, 4).join(' ')}`);

/* ── R7：reduced-motion ───────────────────────────────────── */
await load(1280, 900, false, [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
const rm = await ev(`getComputedStyle(document.querySelector('.rc-tile'), '::before').transitionDuration`);
claim('R7', rm === '0s', `reduced-motion 下環的過場 ${rm}（預期 0s）`);

/* ── R8：390 寬不溢出（G-230⑤：跟模擬寬度常數比，不跟 innerWidth 比） ── */
const W = 390; await load(W, 844, true);
const ov = await ev(String.raw`(() => { const W = ${W}; const out = []; for (const e of document.querySelectorAll('body *')) { if (e.closest('.rc-scroll') && !e.matches('.rc-scroll')) continue; const r = e.getBoundingClientRect(); if (r.width && r.right > W + .5) out.push((e.className || e.tagName) + ' ' + Math.round(r.right)); } return { sw: document.documentElement.scrollWidth, out }; })()`);
claim('R8', ov.sw <= W && ov.out.length === 0, `390 寬：scrollWidth ${ov.sw}（≤ ${W}）、超出右緣的元素 ${ov.out.length} ${ov.out.slice(0, 3).join(' ｜ ')}`);

/* ── R9：窄層卡片圓角 20、環跟上 ───────────────────────────── */
const nr = await ev(`(() => { const e = document.querySelector('.rc-card'); return getComputedStyle(e).borderRadius + '/' + getComputedStyle(e, '::before').borderRadius; })()`);
claim('R9', nr === '20px/20px', `390 寬特色卡圓角／環圓角 ${nr}（預期 20px/20px —— 原站窄層 --card-radius 20px）`);

fin(); kill(); process.exit(reds.length ? 1 : 0);
