#!/usr/bin/env node
/* _sw-claims-2026-12-05.mjs — sweep-rim（mask-ringed 第 2 份）主張腳本（瀏覽器與 PNG 解碼沿用 _rc-claims）
 * 用法：node scripts/_sw-claims-2026-12-05.mjs [bundleDir]   預設 bundles/sweep-rim；負向控制傳 scratch 副本
 * 輸出每條主張 ✓/✗ 與原始值；結尾 REDS=<逗號清單>（全綠印 REDS=none）；崩潰印 REDS=…,CRASH
 *
 * 集合從哪裡來（G-231 動作 1：成員資格不准讀自受測檔）：
 *   「環宿主」「掃入宿主」＝ examples/ui-kit.html 原始碼裡 class 含 sw-rim／sw-sweep 的 data-host 名單（夾具，不是受測的 CSS）
 *   每個宿主「應該拿到哪組顏料」＝ 它最近的 [data-surface] 祖先（markup）× 下面 PIG 常數（原站 capture 逐字的第一個色標）
 *   —— 不讀 rim.css 的 near／far 指派
 *   環寬預期值 ＝ 主張自己注入的值（S10），不是讀 rim.css
 * 主張的前提（G-231 動作 2）：S3 要有「巢狀」樣本 —— 深色頁裡的淺色面板（menu、role-light）與淺色帶（band）；
 *   那些宿主的表面跟 :root／body 不同，「漸層在根上組好」這個陷阱碰得到它們（G-232 動作 1）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const B = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/sweep-rim'));
const URL0 = 'file://' + path.join(B, 'examples/ui-kit.html');
const reds = []; let n = 0;
const claim = (id, ok, msg) => { n++; console.log(`${ok ? '✓' : '✗'} ${id}  ${msg}`); if (!ok) reds.push(id); };
const fin = tag => { console.log(`\n${n - reds.length}/${n}  REDS=${reds.length ? reds.join(',') : 'none'}${tag || ''}`); };
process.on('uncaughtException', e => { console.log('CRASH', e && e.stack || e); fin(',CRASH'); kill(); process.exit(2); });

// 原站色標的第一個色（captures/sentry-ring/styles.css：secondary-dark 環＝lt-pink 起、secondary-light 環＝dk-pink 起、gold 起於 #ffb287）
const PIG = { sunrise: [250, 127, 170], dusk: [200, 56, 82], gold: [255, 178, 135] };
const ROLE = { dark: { near: 'sunrise', far: 'dusk' }, light: { near: 'dusk', far: 'sunrise' } };

/* ── 原始碼層 ───────────────────────────────────────────── */
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const cssFiles = walk(B).filter(f => f.endsWith('.css'));
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const allCss = cssFiles.map(f => [path.relative(B, f), strip(readFileSync(f, 'utf8'))]);
const excl = allCss.flatMap(([f, s]) => (s.match(/(^|[;{\s])mask\s*:[^;}]*\bexclude\b/g) || []).map(() => f));
claim('S1a', excl.length === 1 && excl[0] === 'tokens/rim.css', `挖空遮罩（mask: … exclude）宣告數 ${excl.length}，位置 ${excl.join(' ') || '—'}（預期 1 條、在 tokens/rim.css）`);
const comp = allCss.filter(([f]) => f.startsWith('components/')).map(([, s]) => s).join('\n');
const siteMask = (comp.match(/mask/g) || []).length;
const litGrad = (comp.match(/gradient\([^;}]*?(#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\()/gi) || []);
claim('S1b', siteMask === 0 && litGrad.length === 0, `components/*.css：mask 字樣 ${siteMask} 處、漸層裡的顏色字面值 ${litGrad.length} 處 ${litGrad.slice(0, 2).join(' ')}（預期都 0：顏料只從 token 來）`);
// 漸層要在讀取端組：任何自訂屬性的值同時含 gradient( 與 var(--sw-near|far|sweep|sunrise|dusk|gold) ⇒ 在宣告處就把表面固定了
const rootPaint = allCss.flatMap(([f, s]) => (s.match(/--[\w-]+\s*:[^;}]*gradient\([^;}]*var\(--sw-(near|far|sweep|sunrise|dusk|gold)\b[^;}]*/g) || []).map(x => f + ': ' + x.slice(0, 60)));
claim('S1c', rootPaint.length === 0, `自訂屬性裡先組好的漸層 ${rootPaint.length} 條 ${rootPaint.slice(0, 2).join(' ｜ ')}（預期 0）`);
const js = readFileSync(path.join(B, 'components/components.bundle.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const jsTouch = (js.match(/sw-rim|sw-sweep|sw-near|sw-far|setProperty|mask|style\.|classList/g) || []);
claim('S1d', jsTouch.length === 0, `components.bundle.js（去註解）碰環／顏料／樣式 ${jsTouch.length} 處 ${jsTouch.slice(0, 4).join(' ')}（預期 0：JS 只寫 data-surface 與 aria-checked）`);

const html = readFileSync(path.join(B, 'examples/ui-kit.html'), 'utf8');
const tags = [...html.matchAll(/<[a-z0-9]+\s[^>]*>/g)].map(m => m[0]);
const hostOf = t => (t.match(/data-host="([^"]+)"/) || [])[1];
const cls = t => (t.match(/class="([^"]*)"/) || [, ''])[1].split(/\s+/);
const RING = tags.filter(t => cls(t).includes('sw-rim')).map(hostOf);
const SWEEP = tags.filter(t => cls(t).includes('sw-sweep')).map(hostOf);
console.log(`   夾具：環宿主 ${RING.length}（${RING.join(' ')}）、掃入宿主 ${SWEEP.length}`);
if (RING.some(h => !h) || SWEEP.some(h => !h)) { console.log('   ⚠ 夾具有宿主沒有 data-host'); }

/* ── 瀏覽器 ─────────────────────────────────────────────── */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-swc-'));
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
  // 頁首下拉預設收起（示範頁不蓋住 hero）；主張要量面板裡那顆淺色表面的按鈕 ⇒ 載入後打開
  await ev(`document.querySelectorAll('details.sw-menu').forEach(d => { d.open = true; })`); await sleep(150);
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


const HOSTINFO = String.raw`((names) => names.map(h => { const e = document.querySelector('[data-host="' + h + '"]'); if (!e) return { h, missing: true };
  const b = getComputedStyle(e, '::before'), a = getComputedStyle(e, '::after'), c = getComputedStyle(e), r = e.getBoundingClientRect();
  const surf = e.closest('[data-surface]'); return { h, surface: surf ? surf.getAttribute('data-surface') : null, surfBg: surf ? getComputedStyle(surf).backgroundColor : null,
    gold: e.classList.contains('sw-pigment--gold'), primary: e.classList.contains('sw-btn--primary'),
    bContent: b.content, bComp: b.maskComposite + '|' + b.webkitMaskComposite, bClip: b.maskClip + '|' + b.webkitMaskClip, bImg: b.backgroundImage, bPad: b.paddingTop, bRad: b.borderTopLeftRadius, bPE: b.pointerEvents, bTop: b.top, bOp: b.opacity, bDisp: b.display, bTr: b.transitionDuration,
    aContent: a.content, aImg: a.backgroundImage, aClip: a.clipPath, aDisp: a.display, aTr: a.transitionDuration, aTop: a.top,
    rad: c.borderTopLeftRadius, bw: c.borderTopWidth, bs: c.borderTopStyle, bc: c.borderTopColor, color: c.color, bg: c.backgroundColor,
    x: r.x, y: r.y + scrollY, w: r.width, ht: r.height, ol: c.outlineStyle + ' ' + c.outlineWidth }; }))`;
const rgbList = s => [...String(s).matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)].map(m => [+m[1], +m[2], +m[3]]);
const same = (a, b) => a && b && a.every((v, i) => Math.abs(v - b[i]) <= 1);
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

/* ── S2：每個環宿主的環宣告 ─────────────────────────────────── */
await load(1280, 900);
let I = await ev(`${HOSTINFO}(${JSON.stringify([...new Set([...RING, ...SWEEP])])})`);
const by = Object.fromEntries(I.map(x => [x.h, x]));
const missing = I.filter(x => x.missing).map(x => x.h);
const ringN = await ev(`document.querySelectorAll('.sw-rim').length`);
claim('S2a', missing.length === 0 && ringN === RING.length, `夾具環宿主 ${RING.length}、頁上 .sw-rim ${ringN}、找不到 ${missing.join(' ') || '0'}`);
const s2 = RING.map(h => by[h]).filter(x => x && !x.missing);
const bad2 = s2.filter(x => !(x.bContent !== 'none' && /exclude|xor/.test(x.bComp) && /content-box/.test(x.bClip) && x.bPE === 'none' && x.bRad === x.rad && x.bPad === x.bw && x.bTop === '-' + x.bw && x.bs === 'solid'));
claim('S2b', s2.length > 0 && bad2.length === 0, `${s2.length} 個環：exclude＋content-box＋pointer-events none＋圓角＝宿主＋環寬＝宿主框寬＋inset＝負框寬；不符 ${bad2.map(x => `${x.h}[${x.bComp} ${x.bClip} pe=${x.bPE} r=${x.bRad}/${x.rad} pad=${x.bPad}/${x.bw} top=${x.bTop} bs=${x.bs}]`).join(' ') || 0}`);
const s3a = s2.filter(x => x.surface === 'light').length, s3d = s2.filter(x => x.surface === 'dark').length;

/* ── S3：顏料角色由表面決定 ─────────────────────────────── */
const exp = (x, role) => x.gold ? PIG.gold : PIG[ROLE[x.surface][role]];
const bad3a = s2.filter(x => !same(rgbList(x.bImg)[0], exp(x, 'near')));
claim('S3a', s3a >= 2 && s3d >= 2 && bad3a.length === 0, `環的第一個色標＝表面的 near（深 ${s3d}、淺 ${s3a} 個；淺色裡含巢狀在深色頁的面板）；不符 ${bad3a.map(x => `${x.h}@${x.surface}=${JSON.stringify(rgbList(x.bImg)[0])}`).join(' ') || 0}`);
const sw = SWEEP.map(h => by[h]).filter(x => x && !x.missing);
const bad3b = sw.filter(x => !same(rgbList(x.aImg)[0], exp(x, x.primary ? 'near' : 'far')));
claim('S3b', sw.length >= 6 && bad3b.length === 0, `${sw.length} 個掃入：主按鈕讀 near、次按鈕讀 far（金色兩者皆金）；不符 ${bad3b.map(x => `${x.h}@${x.surface}${x.primary ? 'P' : 'S'}=${JSON.stringify(rgbList(x.aImg)[0])}`).join(' ') || 0}`);
const gold = sw.filter(x => x.gold);
claim('S3c', gold.length >= 1 && gold.every(x => same(rgbList(x.aImg)[0], PIG.gold)), `金色主按鈕 ${gold.length} 個，掃入起於 #FFB287：${gold.map(x => JSON.stringify(rgbList(x.aImg)[0])).join(' ')}`);
// 換表面：按切換鈕 ⇒ 同一顆按鈕的環與掃入互換
const sw0 = by['swap'];
await ev(`document.querySelector('[data-sw-swap]').click()`); await sleep(400);
const sw1 = (await ev(`${HOSTINFO}(["swap"])`))[0];
const pressed = await ev(`document.querySelector('[data-sw-swap]').getAttribute('aria-checked')`);
claim('S3d', sw0 && sw1.surface === 'light' && pressed === 'true' && same(rgbList(sw1.bImg)[0], PIG.dusk) && same(rgbList(sw1.aImg)[0], PIG.sunrise) && same(rgbList(sw0.bImg)[0], PIG.sunrise),
  `切換後 swap 表面 ${sw0?.surface}→${sw1.surface}、aria-checked ${pressed}；環 ${JSON.stringify(rgbList(sw0?.bImg)[0])}→${JSON.stringify(rgbList(sw1.bImg)[0])}、掃入 ${JSON.stringify(rgbList(sw0?.aImg)[0])}→${JSON.stringify(rgbList(sw1.aImg)[0])}`);

/* ── S4：狀態 ───────────────────────────────────────────── */
await load(1280, 900);
const rest = (await ev(`${HOSTINFO}(${JSON.stringify(SWEEP)})`));
const bad4r = rest.filter(x => !(x.aClip.replace(/\s+/g, ' ') === 'inset(0px 100% 0px 0px)' && (!RING.includes(x.h) || x.bOp === '1')));
claim('S4a', bad4r.length === 0, `平時：掃入 clip inset(0 100% 0 0)、環 opacity 1；不符 ${bad4r.map(x => `${x.h}[${x.aClip} ${x.bOp}]`).join(' ') || 0}`);
const hov = [];
for (const h of ['hero', 'role-light', 'menu', 'hero-primary']) {
  await ev(`document.querySelector('[data-host="${h}"]').scrollIntoView({block:'center'})`); await sleep(250);
  const p = await ev(`(() => { const r = document.querySelector('[data-host="${h}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y }); await sleep(600);
  const x = (await ev(`${HOSTINFO}(["${h}"])`))[0]; hov.push(x);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }); await sleep(450);
}
const bad4h = hov.filter(x => !(/^inset\(0px\)$/.test(x.aClip) && (!RING.includes(x.h) || x.bOp === '0')));
claim('S4b', bad4h.length === 0, `hover（hero／role-light／menu 次按鈕、hero 主按鈕）：掃入 inset(0)、環 opacity 0；${hov.map(x => `${x.h}[${x.aClip} ${x.bOp}]`).join(' ')}`);
await ev(`document.activeElement && document.activeElement.blur(); window.scrollTo(0,0)`);
let kb = null;
for (let i = 0; i < 12; i++) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await sleep(120);
  const h = await ev(`document.activeElement && document.activeElement.getAttribute('data-host')`);
  if (h === 'nav') { await sleep(600); kb = (await ev(`${HOSTINFO}(["nav"])`))[0]; kb.fv = await ev(`document.activeElement.matches(':focus-visible')`); break; }
}
claim('S4c', kb && kb.fv && /^inset\(0px\)$/.test(kb.aClip) && kb.bOp === '0' && /solid 2px/.test(kb.ol), `鍵盤 Tab 到頁首 Get demo：${kb ? `:focus-visible ${kb.fv}、掃入 ${kb.aClip}、環 ${kb.bOp}、outline ${kb.ol}` : '沒走到'}`);

/* ── S5：像素 —— 有環 vs 關環 ───────────────────────────── */
await load(1280, 900);
const geo = await ev(`${HOSTINFO}(${JSON.stringify(RING)})`);
const A = await fullShot();
await ev(`(() => { const s = document.createElement('style'); s.textContent = '.sw-rim::before{display:none!important}'; document.head.appendChild(s); })()`); await sleep(300);
const Bs = await fullShot();
const d = (x, y) => { const p = A.px(x, y), q = Bs.px(x, y); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); };
const px5 = geo.filter(x => x.w > 0 && x.y + x.ht < A.H).map(x => { const cy = Math.round(x.y + x.ht / 2), cx = Math.round(x.x + x.w / 2);
  const band = Math.max(d(Math.round(x.x) + 1, cy), d(Math.round(x.x + x.w) - 2, cy));
  let mid = 0; for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) mid = Math.max(mid, d(cx + xx, cy + yy));
  const out = d(Math.round(x.x), Math.round(x.y)); return { h: x.h, band, mid, out }; });
const bad5 = px5.filter(x => !(x.band > 60 && x.mid <= 3 && x.out <= 30));
claim('S5', px5.length === RING.length && bad5.length === 0, `${px5.length} 個環逐點相減：環帶 Δ>60、中央 9×9 Δ≤3、圓角外角 Δ≤30；${px5.map(x => `${x.h}:${x.band}/${x.mid}/${x.out}`).join(' ')}`);

/* ── S6：forced-colors ─────────────────────────────────────── */
await load(1280, 900, false, [{ name: 'forced-colors', value: 'active' }]);
const fcm = await ev(`matchMedia('(forced-colors: active)').matches`);
const fc = await ev(`${HOSTINFO}(${JSON.stringify(SWEEP)})`);
const bad6 = fc.filter(x => !((x.bDisp === 'none' || x.bContent === 'none' || !RING.includes(x.h)) && (x.aDisp === 'none' || x.aContent === 'none') && x.bs === 'solid' && parseFloat(x.bw) >= 1 && !/, 0\)$/.test(x.bc) && x.bc !== 'transparent'));
claim('S6', fcm && fc.length > 0 && bad6.length === 0, `forced-colors 模擬 ${fcm}；${fc.length} 個宿主：環／掃入關掉、宿主框 solid 且不透明；不符 ${bad6.map(x => `${x.h}[${x.bDisp}/${x.aDisp} ${x.bs} ${x.bw} ${x.bc}]`).join(' ') || 0}`);

/* ── S7：reduced-motion ───────────────────────────────────── */
await load(1280, 900, false, [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
const rm = await ev(`${HOSTINFO}(${JSON.stringify(SWEEP)})`);
const bad7 = rm.filter(x => !(x.aTr === '0s' && (!RING.includes(x.h) || x.bTr === '0s')));
claim('S7', bad7.length === 0, `reduced-motion：環與掃入的過場 0s；不符 ${bad7.map(x => `${x.h}[${x.bTr}/${x.aTr}]`).join(' ') || 0}`);

/* ── S8：390 寬不溢出（跟 390 比，不跟 innerWidth 比；KNOWN-ISSUES 11-25） ── */
await load(390, 844, true);
const W = 390; const sw8 = await ev('document.documentElement.scrollWidth');
const over = await ev(`[...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > ${W} + .5 && getComputedStyle(e).display !== 'none' && !e.closest('pre'); }).slice(0, 4).map(e => e.tagName + '.' + e.className.split(' ')[0] + ':' + Math.round(e.getBoundingClientRect().right))`);
claim('S8', sw8 <= W && over.length === 0, `390 寬：scrollWidth ${sw8}（預期 ≤ ${W}）、超出右緣的元素 ${over.join(' ') || 0}`);

/* ── S9：對比（字 vs 平時底、字 vs 掃入的每個色標） ─────────── */
await load(1280, 900);
const c9 = await ev(`${HOSTINFO}(${JSON.stringify(SWEEP)})`);
const rows9 = c9.map(x => { const ink = rgbList(x.color)[0]; const restBg = x.primary ? rgbList(x.bg)[0] : rgbList(x.surfBg)[0];
  const stops = rgbList(x.aImg); const vals = [cr(ink, restBg), ...stops.map(s => cr(ink, s))]; return { h: x.h, min: Math.min(...vals), vals }; });
const bad9 = rows9.filter(x => !(x.min >= 4.5));
claim('S9', rows9.length === SWEEP.length && bad9.length === 0, `${rows9.length} 個按鈕：字 vs 平時底／掃入三個色標 最低 ${Math.min(...rows9.map(x => x.min)).toFixed(2)}；< 4.5 ${bad9.map(x => `${x.h}:${x.vals.map(v => v.toFixed(2)).join('/')}`).join(' ') || 0}`);

/* ── S10：環寬只有一個來源 ──────────────────────────────── */
await ev(`document.documentElement.style.setProperty('--sw-rim-w', '3px')`); await sleep(200);
const t10 = await ev(`${HOSTINFO}(${JSON.stringify(RING)})`);
const bad10 = t10.filter(x => !(x.bPad === '3px' && x.bw === '3px' && x.bTop === '-3px'));
claim('S10', bad10.length === 0, `根上 --sw-rim-w: 3px ⇒ ${t10.length} 個環的 padding、宿主框、inset 全跟著變；不符 ${bad10.map(x => `${x.h}[${x.bPad} ${x.bw} ${x.bTop}]`).join(' ') || 0}`);

fin(''); kill(); process.exit(0);
