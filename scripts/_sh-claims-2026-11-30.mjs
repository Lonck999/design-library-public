#!/usr/bin/env node
/* _sh-claims-2026-11-30.mjs — subject-hold（focal-framed 第 1 份）的主張
 *
 * 跑 examples/ui-kit.html（BUNDLE_DIR 可指到 scratch 副本給負向控制用）。
 * 視窗矩陣：1440×900、1024×800、750×900、749×900、390×844（＝ _rf-orig 的五個寬）＋ 1440×600、1920×1080（壓力：框比例更極端）
 * 🔴 G-226／G-227：主張裡沒有猜的數字 —— 框比例的預期值從 tokens/frame.css 原文解析；焦點從 markup 的 --focal 讀；
 *    tab 寬高從 computed 讀；張數從 DOM 數；「一條規則」從原始碼數。容差（±0.002 比例、±1px）是量測捨入，寫在用到的地方。
 * 🔴 G-225：找元素用 data-demo／data-scene（不在植入清單裡的鉤子），不用受測的 class。
 * 🔴 G-227②：每一條「每一個 X 都 Y」同時斷言 X 非空。
 */
import { spawn } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { readFileSync, existsSync, mkdtempSync, rmSync, statSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const BUNDLE = process.env.BUNDLE_DIR || join(ROOT, 'bundles', 'subject-hold');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = await new Promise(ok => { const s = createServer((req, res) => {
  const p = join(BUNDLE, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(BUNDLE) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
}); s.listen(0, '127.0.0.1', () => ok(s)); });
const base = `http://127.0.0.1:${srv.address().port}`;
const port = 9300 + (process.pid % 300);
const profile = mkdtempSync(join(tmpdir(), '_tmp-sh-claims-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let killed = false;
const reap = () => { if (!killed) { killed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} } };
process.on('exit', reap);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { reap(); process.exit(1); });
process.on('uncaughtException', e => { console.error('🔴 uncaught:', e?.stack || e); console.log('REDS=RUN'); reap(); process.exit(2); });
process.on('unhandledRejection', e => { console.error('🔴 unhandled:', e?.stack || e); console.log('REDS=RUN'); reap(); process.exit(2); });
let ws; for (let i = 0; i < 80 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl; } catch { await sleep(250); } }
const sock = new WebSocket(ws); await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
let id = 0; const pend = new Map();
sock.onmessage = e => { const m = JSON.parse(e.data.toString()); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
const cmd = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await cmd('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => cmd(m, p, sessionId);
await S('Runtime.enable'); await S('Page.enable');
const ev = async expr => { const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };
async function open(w, h, extra = []) {
  await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await S('Emulation.setEmulatedMedia', { media: '', features: [{ name: 'prefers-color-scheme', value: 'light' }, ...extra] });
  await S('Page.navigate', { url: `${base}/examples/ui-kit.html` }); await sleep(700);
  await ev(`(async () => { document.querySelectorAll('img').forEach(i => i.loading = 'eager'); await document.fonts.ready; await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); return 1; })()`);
  await sleep(300);
}
function decodePng(b64) {
  const buf = Buffer.from(b64, 'base64'); let o = 8, idat = [], w, h, ct;
  while (o < buf.length) { const len = buf.readUInt32BE(o); const t = buf.toString('ascii', o + 4, o + 8); const d = buf.subarray(o + 8, o + 8 + len);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (t === 'IDAT') idat.push(d); o += 12 + len; }
  const ch = { 2: 3, 6: 4 }[ct]; const raw = inflateSync(Buffer.concat(idat)); const stride = w * ch;
  const out = Buffer.alloc(h * stride); let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)); const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch] : 0, b = prev[x], c = x >= ch ? prev[x - ch] : 0; let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
      cur[x] = v & 255;
    }
    prev = cur;
  }
  return { w, h, px: (x, y) => { const i = y * stride + x * ch; return [out[i], out[i + 1], out[i + 2]]; } };
}
// 視窗截圖（不用 clip ⇒ 沒有文件座標問題，G-214）
const viewportShot = async () => decodePng((await S('Page.captureScreenshot', { format: 'png' })).data);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

const results = [];
const claim = (n, title, ok, detail) => { results.push({ n, ok }); console.log(`${ok ? '✓' : '✗'} ${n} ${title}${detail ? '  — ' + detail : ''}`); };

/* ── 原始碼（F3 F4 F9 F11 從檔案數，不從頁面）── */
const read = p => readFileSync(join(BUNDLE, p), 'utf8');
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const cssFiles = [];
const walk = d => { for (const f of readdirSync(join(BUNDLE, d), { withFileTypes: true })) { const p = join(d, f.name); if (f.isDirectory()) walk(p); else if (p.endsWith('.css')) cssFiles.push(p); } };
walk('.');
const css = Object.fromEntries(cssFiles.map(p => [p, stripComments(read(p))]));
const frameCss = css['tokens/frame.css'], layoutCss = css['components/layout.css'];
const SCENES = JSON.parse(read('assets/scenes/scenes.json'));
const SUBJECT = hex(Object.values(SCENES)[0].subject);
// 框比例 token 的預期值：從 frame.css 原文解析（不寫死）
const AR = {}; for (const m of frameCss.matchAll(/--sh-ar-([a-z]+):\s*([\d.]+)\s*\/\s*([\d.]+)/g)) AR[m[1]] = +m[2] / +m[3];
console.log(`# 來源：${cssFiles.length} 支 CSS；frame.css 框比例 token ${JSON.stringify(Object.fromEntries(Object.entries(AR).map(([k, v]) => [k, +v.toFixed(4)])))}；scenes ${Object.keys(SCENES).length} 張，主體色 ${Object.values(SCENES)[0].subject}`);

{ // F3 全 bundle 唯一一條 object-position，且讀 --focal
  const hits = Object.entries(css).flatMap(([p, s]) => [...s.matchAll(/object-position\s*:\s*([^;}]+)/g)].map(m => `${p}: ${m[1].trim()}`));
  claim('F3', '全 bundle 只有一條 object-position，在 tokens/frame.css、值讀 var(--focal, 50% 50%)', hits.length === 1 && /^tokens\/frame\.css: var\(--focal,\s*50% 50%\)$/.test(hits[0]), hits.join(' ｜ ') || '0 條');
}
{ // F4 元件不寫比例數字：layout.css 0 條 aspect-ratio；--sh-frame 只能被指派 var(--sh-ar-*)／auto／initial
  const ar = [...layoutCss.matchAll(/(?<![-\w])aspect-ratio\s*:\s*([^;}]+)/g)].map(m => m[1].trim());
  const assigns = [...layoutCss.matchAll(/--sh-frame\s*:\s*([^;}]+)/g)].map(m => m[1].trim());
  const bad = assigns.filter(v => !/^(var\(--sh-ar-[a-z]+\)|auto|initial)$/.test(v));
  const frameAR = [...frameCss.matchAll(/(?<![-\w])aspect-ratio\s*:\s*([^;}]+)/g)].map(m => m[1].trim());
  claim('F4', '元件 CSS 0 條 aspect-ratio、--sh-frame 只指派 token／auto／initial；frame.css 的 aspect-ratio 只有「token→--ratio 退路」與 fill 的 auto',
    ar.length === 0 && assigns.length > 0 && bad.length === 0 && frameAR.length === 2 && frameAR.includes('var(--sh-frame, var(--ratio, auto))') && frameAR.includes('auto'),
    `layout aspect-ratio ${ar.length}、--sh-frame 指派 ${assigns.length}（不合格 ${bad.join(',') || 0}）、frame.css ${frameAR.join(' ｜ ')}`);
}
{ // F9 JS 不讀不算不寫取景
  const js = stripComments(read('components/components.bundle.js'));
  const BAN = ['naturalWidth', 'naturalHeight', 'videoWidth', 'getBoundingClientRect', 'offsetWidth', 'offsetHeight', 'clientWidth', 'objectPosition', 'object-position', 'aspectRatio', 'aspect-ratio', '--focal', '--ratio', '--sh-frame', 'setProperty', '.style'];
  const found = BAN.filter(b => js.includes(b));
  claim('F9', '元件 JS 不讀圖尺寸、不讀版面尺寸、不碰焦點／比例／inline style', found.length === 0, found.join(',') || '0 個禁字');
}
{ // F11 reduced-motion：條件逐字、裡面真的把層疊輪播的 transition 壓到 0.01ms（G-227③）
  const m = layoutCss.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\}\s*\}/);
  const ok = !!m && /\.sh-layered__panel[^{]*\{[^}]*transition-duration:\s*0\.01ms/.test(m[1] + '}');
  claim('F11a', 'layout.css 有 @media (prefers-reduced-motion: reduce)，裡面把 .sh-layered__panel 的 transition-duration 壓到 0.01ms', ok, m ? m[1].trim().slice(0, 120) : '找不到條件');
}

/* ── 頁面量測 ── */
const MEASURE = String.raw`(() => {
  const pct = (s, i) => { const p = String(s).trim().split(/\s+/)[i]; return p && p.endsWith('%') ? parseFloat(p) / 100 : 0.5; };
  const out = [];
  for (const fr of document.querySelectorAll('[data-scene]')) {
    const img = fr.querySelector('img'); if (!img) continue;
    const r = img.getBoundingClientRect(), fr_r = fr.getBoundingClientRect(); const cs = getComputedStyle(img);
    const panel = fr.closest('[data-demo=layered] article');
    const focal = getComputedStyle(fr).getPropertyValue('--focal').trim() || '50% 50%';
    const nw = img.naturalWidth, nh = img.naturalHeight;
    const fxI = pct(focal, 0), fyI = pct(focal, 1);
    const s = Math.max(r.width / nw, r.height / nh), ow = nw * s - r.width, oh = nh * s - r.height;
    const land = (px, py) => [(fxI * nw * s - ow * px) / r.width, (fyI * nh * s - oh * py) / r.height];
    const [fx, fy] = land(pct(cs.objectPosition, 0), pct(cs.objectPosition, 1));
    const [cx, cy] = land(0.5, 0.5);
    const demo = fr.closest('[data-demo]')?.dataset.demo;
    // 這個框在畫面上露出多少（被祖先 overflow 裁切）
    let vis = { l: fr_r.left, r: fr_r.right, t: fr_r.top, b: fr_r.bottom };
    for (let a = fr.parentElement; a && a !== document.body; a = a.parentElement) { const acs = getComputedStyle(a); if (acs.overflow !== 'visible') { const ar = a.getBoundingClientRect(); vis = { l: Math.max(vis.l, ar.left), r: Math.min(vis.r, ar.right), t: Math.max(vis.t, ar.top), b: Math.min(vis.b, ar.bottom) }; } }
    out.push({ scene: fr.dataset.scene, demo, frame: fr.dataset.frame || '', active: panel ? panel.getAttribute('aria-current') === 'true' : null,
      w: r.width, h: r.height, fw: fr_r.width, fh: fr_r.height, nw, nh, fit: cs.objectFit, pos: cs.objectPosition, focal, fx, fy, cx, cy, fxI, fyI,
      full: vis.r - vis.l >= fr_r.width - 1 && vis.b - vis.t >= fr_r.height - 1 });
  }
  return out;
})()`;

const VIEWS = [[1440, 900], [1024, 800], [750, 900], [749, 900], [390, 844], [1440, 600], [1920, 1080]];
const F1bad = [], F2bad = [], F5bad = [], F7bad = [], F8bad = [], F10bad = [], F2ctlBad = []; let F1n = 0, F2n = 0, F5n = 0, F7n = 0, F8n = 0, F2ctl = 0;
const lostIfCentered = [];
for (const [W, H] of VIEWS) {
  await open(W, H);
  const nPanels = await ev(`document.querySelectorAll('[data-demo=layered] article').length`);
  for (let t = 0; t < nPanels; t++) {
    if (t > 0) { await ev(`document.querySelectorAll('[data-demo=layered] article')[${t}].querySelector('button').click()`); await sleep(900); }
    const ms = await ev(MEASURE);
    for (const m of ms) {
      if (t > 0 && m.demo !== 'layered') continue;   // 非 layered 的框只在第一輪量
      F1n++;
      // 框高 0 ⇒ 落點是 NaN，經 returnByValue 變成 null（no-ratio-fallback 植入第一輪讓整支崩成 RUN）—— 當成這張的失敗，不讓腳本崩
      const num = v => typeof v === 'number' && Number.isFinite(v);
      if (![m.fx, m.fy, m.cx, m.cy].every(num)) { F1bad.push(`${W}×${H} ${m.demo}:${m.scene} 框 ${m.w}×${m.h} 落點算不出來`); continue; }
      const tag = `${W}×${H}${m.demo === 'layered' ? '/tab' + t : ''} ${m.demo}:${m.scene}${m.frame ? '(' + m.frame + ')' : ''}`;
      if (m.fit !== 'cover' || Math.abs(m.fx - m.fxI) > 0.002 || Math.abs(m.fy - m.fyI) > 0.002 || m.fx < 0 || m.fx > 1 || m.fy < 0 || m.fy > 1)
        F1bad.push(`${tag} fit=${m.fit} 焦點 ${m.focal} 落在 (${m.fx.toFixed(3)},${m.fy.toFixed(3)})`);
      if (m.cx < 0 || m.cx > 1 || m.cy < 0 || m.cy > 1) lostIfCentered.push(`${tag} 置中時 (${m.cx.toFixed(2)},${m.cy.toFixed(2)})`);
    }
    // F2 像素：每個「整個露出」的框，捲到畫面中央、截視窗、讀焦點落點那一格
    for (const m of ms.filter(m => m.full && (t === 0 || m.demo === 'layered') && [m.fx, m.fy].every(v => typeof v === 'number' && Number.isFinite(v)))) {
      const pos = await ev(`(() => { const fr = [...document.querySelectorAll('[data-scene]')].filter(f => f.closest('[data-demo]')?.dataset.demo === ${JSON.stringify(m.demo)} && f.dataset.scene === ${JSON.stringify(m.scene)} && (f.dataset.frame || '') === ${JSON.stringify(m.frame)})[0];
        fr.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = fr.querySelector('img').getBoundingClientRect();
        return { x: r.left + ${m.fx} * r.width, y: r.top + ${m.fy} * r.height, vh: innerHeight, vw: innerWidth, box: { l: Math.ceil(r.left), t: Math.ceil(r.top), r: Math.floor(r.right) - 1, b: Math.floor(r.bottom) - 1 } }; })()`);
      await sleep(120);
      if (pos.y < 0 || pos.y >= pos.vh || pos.x < 0 || pos.x >= pos.vw) continue;
      F2n++;
      const shot = await viewportShot();
      const x = Math.min(shot.w - 1, Math.max(0, Math.round(pos.x))), y = Math.min(shot.h - 1, Math.max(0, Math.round(pos.y)));
      // 焦點在框邊（L3 的 y=0.54%）時取框內 1px
      const yy = Math.min(shot.h - 1, y + (m.fy < 0.02 ? 1 : 0));
      const c = shot.px(x, yy);
      // 取焦點 ±R px 的鄰域（L3 的焦點落在圓盤的黑框線上，1920 寬那一格是框線與黃的混色 rgb(132,105,43)，第三輪紅過）；
      //   鄰域只取在框內的像素；遠角對照（F2c）用同一個鄰域大小，判準放寬多少、對照就同樣放寬多少
      const R = 3;
      const near = (cx0, cy0, box) => { const o = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const px = cx0 + dx, py = cy0 + dy; if (px < 0 || py < 0 || px >= shot.w || py >= shot.h) continue; if (box && (px < box.l || px > box.r || py < box.t || py > box.b)) continue; o.push(shot.px(px, py)); } return o; };
      // 主體＝黃圓盤＋黑框＋黑圓心；縮小後邊緣是兩者的混色（rgb(193,154,62)＝黃 × 0.8、rgb(44,35,14)≈黃 × 0.18，前兩輪各紅一次）
      // ⇒ 判準：離「黃 × t」線段 < 30，且 t 在兩端（≥ 0.6 偏黃、≤ 0.3 偏黑）。背景 #6E5A4C 離線段 39、t 0.49、#4F5C4D t 0.42 —— 中段排除就擋掉它們
      //   判準的鑑別力由下面的「遠角」對照驗（F2c）
      const isSubject = c => { const tt = Math.max(0, Math.min(1, (c[0] * SUBJECT[0] + c[1] * SUBJECT[1] + c[2] * SUBJECT[2]) / (SUBJECT[0] ** 2 + SUBJECT[1] ** 2 + SUBJECT[2] ** 2)));
        return dist(c, SUBJECT.map(v => v * tt)) < 30 && (tt >= 0.6 || tt <= 0.3); };
      if (!near(x, yy, pos.box).some(isSubject)) F2bad.push(`${W}×${H}${m.demo === 'layered' ? '/tab' + t : ''} ${m.demo}:${m.scene} 焦點像素 (${x},${yy}) = rgb(${c.join(',')})（±${R}px 內沒有主體色）`);
      // 鑑別力對照：同一個框離焦點最遠的那個角（內縮 3px）必須「不是主體」—— 判準若連背景都放過，這裡會紅
      const far = await ev(`(() => { const fr = [...document.querySelectorAll('[data-scene]')].filter(f => f.closest('[data-demo]')?.dataset.demo === ${JSON.stringify(m.demo)} && f.dataset.scene === ${JSON.stringify(m.scene)} && (f.dataset.frame || '') === ${JSON.stringify(m.frame)})[0];
        const r = fr.getBoundingClientRect(); return { x: ${m.fx} > 0.5 ? r.left + 3 : r.right - 4, y: ${m.fy} > 0.5 ? r.top + 3 : r.bottom - 4 }; })()`);
      const fxp = Math.min(shot.w - 1, Math.max(0, Math.round(far.x))), fyp = Math.min(shot.h - 1, Math.max(0, Math.round(far.y)));
      const fc = shot.px(fxp, fyp);
      F2ctl++; if (near(fxp, fyp).some(isSubject)) F2ctlBad.push(`${W}×${H} ${m.demo}:${m.scene} 遠角 ±${R}px 內 rgb(${fc.join(',')}) 被判成主體`);
    }
    if (t === 0) {
      // F5 框比例＝token（從 frame.css 解析）；split 窄層與 film ＝ --ratio
      const fr = await ev(`[...document.querySelectorAll('[data-demo] .sh-frame, [data-demo].sh-frame, [data-demo] [data-scene]')].filter((e, i, a) => a.indexOf(e) === i).map(f => { const r = f.getBoundingClientRect(); return { demo: f.closest('[data-demo]').dataset.demo, frame: f.dataset.frame || '', ar: r.width / r.height, w: r.width, h: r.height, ratio: getComputedStyle(f).getPropertyValue('--ratio').trim() }; })`);
      const want = f => f.demo === 'cards' ? AR.card : f.demo === 'reads' ? AR.resource : f.demo === 'trio' ? AR[{ card: 'card', square: 'square', banner: 'banner' }[f.frame]] : (f.demo === 'film' || (f.demo === 'split' && W < 750)) ? (([a, b]) => +a / +b)(f.ratio.split('/').map(s => s.trim())) : null;
      // f.ar 在框高 0 時是 Infinity，經 returnByValue 變 null ⇒ 一律用 fmt() 印，不呼叫 toFixed（no-ratio-fallback 植入第二輪崩在這裡）
      const fmt = (v, d) => typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : String(v);
      for (const f of fr) { const wv = want(f); if (wv == null) continue; F5n++; if (!(f.h > 0) || !(typeof f.ar === 'number') || Math.abs(f.ar / wv - 1) > 0.01) F5bad.push(`${W} ${f.demo}${f.frame ? '(' + f.frame + ')' : ''} ${fmt(f.w, 0)}×${fmt(f.h, 0)} ar=${fmt(f.ar, 3)} 應為 ${fmt(wv, 3)}`); }
      // F10 沒有橫向溢出（document 與每個 overflow auto/scroll 容器；跟模擬寬度常數比，G-224③）
      const ov = await ev(`(() => { const o = []; if (document.documentElement.scrollWidth > ${W}) o.push('document ' + document.documentElement.scrollWidth); for (const e of document.querySelectorAll('*')) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) o.push(e.className + ' ' + e.scrollWidth + '/' + e.clientWidth); } return o; })()`);
      F10bad.push(...ov.map(o => `${W}×${H} ${o}`));
    }
    // F7／F8 層疊輪播幾何（每個狀態）
    const lay = await ev(`(() => { const root = document.querySelector('[data-demo=layered]'); const cs = getComputedStyle(root); const ps = [...root.querySelectorAll('article')];
      return { rootW: root.getBoundingClientRect().width, tabW: parseFloat(cs.getPropertyValue('--sh-tab-w')), tabH: parseFloat(cs.getPropertyValue('--sh-tab-h')), panelH: parseFloat(cs.getPropertyValue('--sh-layer-panel-h-n')),
        ps: ps.map(p => { const r = p.getBoundingClientRect(), c = p.querySelector('img').closest('figure').parentElement.getBoundingClientRect(); return { cur: p.getAttribute('aria-current'), w: r.width, h: r.height, cw: c.width, ch: c.height, inert: p.querySelector('figure').parentElement.inert }; }) }; })()`);
    const n = lay.ps.length, curs = lay.ps.filter(p => p.cur === 'true');
    if (W >= 750) {
      F7n++;
      const activeW = lay.rootW - (n - 1) * lay.tabW;
      const bad = curs.length !== 1 || lay.ps.findIndex(p => p.cur === 'true') !== t || lay.ps.some(p => Math.abs((p.cur === 'true' ? activeW : lay.tabW) - p.w) > 1 || Math.abs(p.cw - activeW) > 1 || p.inert === (p.cur === 'true'));
      if (bad) F7bad.push(`${W}×${H}/tab${t} 根 ${lay.rootW} tab ${lay.tabW} ⇒ 作用中應 ${activeW}｜` + lay.ps.map(p => `${p.cur === 'true' ? '*' : ''}${p.w.toFixed(0)}(內容 ${p.cw.toFixed(0)}${p.inert ? ' inert' : ''})`).join(' '));
    } else {
      F8n++;
      const bad = curs.length !== 1 || lay.ps.findIndex(p => p.cur === 'true') !== t || lay.ps.some(p => Math.abs((p.cur === 'true' ? lay.panelH : lay.tabH) - p.h) > 1 || Math.abs(p.ch - lay.panelH) > 1);
      if (bad) F8bad.push(`${W}×${H}/tab${t} 作用中應 ${lay.panelH}、其他 ${lay.tabH}｜` + lay.ps.map(p => `${p.cur === 'true' ? '*' : ''}${p.h.toFixed(0)}(內容 ${p.ch.toFixed(0)})`).join(' '));
    }
  }
}
claim('F1', `每個框（${VIEWS.length} 種視窗 × 層疊輪播每個狀態）的焦點都落在框上同一個百分比位置、在框內，object-fit: cover`, F1n > 0 && F1bad.length === 0, `${F1n} 次量測${F1bad.length ? '；' + F1bad.slice(0, 4).join(' ｜ ') : ''}`);
claim('F2', '整個露出的框：截圖上焦點那一格是主體（黃 #F2C14E 或圓心黑點），不是背景', F2n > 0 && F2bad.length === 0, `${F2n} 格${F2bad.length ? '；' + F2bad.slice(0, 4).join(' ｜ ') : ''}`);
claim('F2c', '鑑別力對照：同一批框離焦點最遠的角都被判成「不是主體」', F2ctl > 0 && F2ctlBad.length === 0, `${F2ctl} 格${F2ctlBad.length ? '；' + F2ctlBad.slice(0, 3).join(' ｜ ') : ''}`);
claim('F2b', '反事實：同樣的框改成置中，至少一張的焦點會被裁出框外（證明 --focal 不是裝飾）', lostIfCentered.length > 0, `${lostIfCentered.length} 次；例 ${lostIfCentered.slice(0, 2).join(' ｜ ')}`);
claim('F5', '框比例＝元件挑的 token（卡片 card、讀物 resource、三框 card/square/banner）；沒挑框（窄層 split、film）＝素材自己的 --ratio', F5n > 0 && F5bad.length === 0, `${F5n} 個框${F5bad.length ? '；' + F5bad.slice(0, 4).join(' ｜ ') : ''}`);
claim('F7', '寬層層疊輪播：作用中＝容器 −(張數−1)×tab 寬、其他＝tab 寬；每張的內容（框）寬永遠＝作用中寬，切換只改露出多少；非作用中的內容 inert', F7n > 0 && F7bad.length === 0, `${F7n} 個狀態${F7bad.length ? '；' + F7bad.slice(0, 3).join(' ｜ ') : ''}`);
claim('F8', '窄層層疊輪播：作用中高＝--sh-layer-panel-h-n、其他＝--sh-tab-h，框高恆＝作用中高', F8n > 0 && F8bad.length === 0, `${F8n} 個狀態${F8bad.length ? '；' + F8bad.slice(0, 3).join(' ｜ ') : ''}`);
claim('F10', '沒有橫向溢出（document 與每個 overflow auto/scroll 容器，跟模擬寬度比）', F10bad.length === 0, F10bad.slice(0, 4).join(' ｜ ') || `${VIEWS.length} 種視窗`);

{ // F6 同一個檔在三種框：同 src、同 --focal、比例不同
  await open(1440, 900);
  const t = await ev(`[...document.querySelectorAll('[data-demo=trio] [data-scene]')].map(f => ({ src: f.querySelector('img').currentSrc, focal: getComputedStyle(f).getPropertyValue('--focal').trim(), ar: f.getBoundingClientRect().width / f.getBoundingClientRect().height }))`);
  const ars = t.map(x => x.ar.toFixed(2));
  claim('F6', '三框示範：同一個檔、同一個 --focal，三個框比例互不相同', t.length === 3 && new Set(t.map(x => x.src)).size === 1 && new Set(t.map(x => x.focal)).size === 1 && new Set(ars).size === 3, `${t.length} 個框；ar ${ars.join(' / ')}`);
  // F12 沒給焦點的圖＝ 50% 50%
  const nf = await ev(`(() => { const f = document.querySelector('[data-demo=reads] [data-scene=P6]'); return { inline: f.getAttribute('style'), pos: getComputedStyle(f.querySelector('img')).objectPosition }; })()`);
  claim('F12', '沒有 --focal 的圖退回 50% 50%（markup 上確實沒寫 --focal）', !/--focal/.test(nf.inline) && nf.pos === '50% 50%', `style="${nf.inline}" ⇒ ${nf.pos}`);
  // F13 字型真的載到
  const fonts = await ev(`[document.fonts.check('700 16px Chivo'), document.fonts.check('400 16px Geist'), [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight).join(',')]`);
  claim('F13', 'Chivo 700 與 Geist 400 都載到', fonts[0] && fonts[1], fonts[2].slice(0, 120));
  // F14 對比：實際元素的字色 vs 背景
  const pairs = await ev(String.raw`(() => {
    const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const L = c => { const v = c.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const bgOf = e => { for (let a = e; a; a = a.parentElement) { const c = getComputedStyle(a).backgroundColor; const m = c.match(/[\d.]+/g); if (m && (m.length < 4 || +m[3] > 0.9)) return rgb(c); } return [255, 255, 255]; };
    const Q = [['split h1（大字 ≥3）', '[data-demo=split] h1', 3], ['split 內文', '[data-demo=split] p', 4.5], ['split 按鈕', '[data-demo=split] a', 4.5], ['卡片標題', '[data-demo=cards] h3', 4.5], ['說明字', '.sh-section__head p', 4.5], ['讀物說明', '[data-demo=reads] p', 4.5], ['輪播說明框', '[data-demo=layered] article[aria-current=true] h3', 4.5], ['輪播按鈕', '[data-demo=layered] article[aria-current=true] a', 4.5], ['ghost 按鈕', '[aria-labelledby=reads-title] .sh-section__head a', 4.5], ['頁尾', 'footer a', 4.5]];
    return Q.map(([n, sel, min]) => { const e = document.querySelector(sel); if (!e) return { n, miss: true }; const r = ratio(rgb(getComputedStyle(e).color), bgOf(e)); return { n, r: +r.toFixed(2), min }; });
  })()`);
  const bad = pairs.filter(p => p.miss || p.r < p.min);
  claim('F14', '文字對比（實際元素的字色 vs 最近的不透明背景）', pairs.length > 0 && bad.length === 0, pairs.map(p => `${p.n} ${p.miss ? '找不到' : p.r}`).join('、'));
}
{ // F11b reduced-motion 下實際的 transition-duration
  await open(1440, 900, [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const d = await ev(`getComputedStyle(document.querySelector('[data-demo=layered] article')).transitionDuration`);
  await open(1440, 900, [{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  const d2 = await ev(`getComputedStyle(document.querySelector('[data-demo=layered] article')).transitionDuration`);
  claim('F11b', 'reduced-motion 下層疊輪播 transition 實際 ≤ 0.01ms；不要求時是 0.6s', d.split(',').every(x => parseFloat(x) <= 0.00001) && d2.split(',').every(x => parseFloat(x) === 0.6), `reduce=${d}；no-preference=${d2}`);
}
const reds = results.filter(r => !r.ok).map(r => r.n);
console.log(`\n${results.length - reds.length}/${results.length}`);
console.log(`REDS=${reds.join(',')}`);
reap();
process.exit(reds.length ? 1 : 0);
