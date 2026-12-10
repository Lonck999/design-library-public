#!/usr/bin/env node
/* _fs-claims-2026-12-01.mjs — focus-step 主張（focal-framed 第 2 份）
 *
 * 用法：node scripts/_fs-claims-2026-12-01.mjs [bundle 目錄，預設 bundles/focus-step]
 *   輸出每條 ✓／✗，最後兩行 `CLAIMS n/m` 與 `REDS=…`（負向控制讀這一行）；有紅 exit 1
 *
 * 門檻的出處（G-226／G-227：數字不寫死、不猜）：
 *   焦點 class 條數 ＝ 2 × (100 ÷ 5 + 1)，並與 captures/ashgrove-focal/_fs-orig.json 的 focalClassRules 比
 *   框尺寸 ＝ _fs-orig.json 同一個視窗量到的原站 hero／band／輪播尺寸（±2px）
 *   主體位置與半徑 ＝ assets/scenes/scenes.json（產生圖檔的同一份資料）
 * 選元素用 data-demo／data-scene／data-frame（G-225：不用受測的 fs-fx-* class 當選擇器）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
const DIR = path.resolve(process.argv[2] || 'bundles/focus-step');
const ORIG = JSON.parse(readFileSync('captures/ashgrove-focal/_fs-orig.json', 'utf8'));
const SCENES = JSON.parse(readFileSync(path.join(DIR, 'assets/scenes/scenes.json'), 'utf8'));
const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.html': 'text/html; charset=utf-8', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const p = path.join(DIR, decodeURIComponent(req.url.split('?')[0])); try { const b = readFileSync(p); res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 200);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-fsc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map(); sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
await send('Page.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
const KIT = `http://127.0.0.1:${srv.address().port}/examples/ui-kit.html`;
async function load(w, h, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: KIT }); await sleep(700);
  await ev(`(async () => { document.querySelectorAll('img').forEach(i => i.loading = 'eager'); await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); return 1; })()`);
  await sleep(250);
}
const results = []; const reds = [];
const claim = (idc, ok, msg) => { results.push(!!ok); if (!ok) reds.push(idc); console.log(`${ok ? '✓' : '✗'} ${idc} ${msg}`); };
const fin = x => Number.isFinite(x) ? x : NaN;   // G-228④：CDP 會把 NaN／Infinity 傳成 null

// ── 原始碼層 ────────────────────────────────────────────────────
const read = p => readFileSync(path.join(DIR, p), 'utf8');
const strip = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
const focusCss = strip(read('tokens/focus.css')), layoutCss = strip(read('components/layout.css')), scenesCss = strip(read('components/scenes.css'));
const js = strip(read('components/components.bundle.js')).replace(/^\s*\/\/.*$/gm, '');
const kitHtml = read('examples/ui-kit.html');
const EXPECT_RULES = 2 * (100 / 5 + 1);
{
  const rx = [...focusCss.matchAll(/\.fs-f([xy])-(\d+)\s*\{\s*--fs-f\1:\s*(\d+)%;\s*\}/g)];
  const bad = rx.filter(m => m[2] !== m[3] || +m[2] % 5);
  const anyCls = (focusCss.match(/\.fs-f[xy]-\d+\s*\{/g) || []).length;
  claim('Q2', rx.length === EXPECT_RULES && anyCls === EXPECT_RULES && bad.length === 0 && ORIG.rules.focalClassRules === EXPECT_RULES,
    `焦點 class 規則 ${rx.length}（任何寫法 ${anyCls}）＝ 2×(100÷5+1) ${EXPECT_RULES} ＝ 原站 ${ORIG.rules.focalClassRules}；名字≠值或非 5 的倍數 ${bad.length}`);
  const all = focusCss + layoutCss + scenesCss;
  const op = (all.match(/object-position\s*:/g) || []).length, bp = (all.match(/background-position\s*:/g) || []).length;
  const opL = ((layoutCss + scenesCss).match(/(object|background)-position\s*:/g) || []).length;
  const assignL = [...(layoutCss + scenesCss).matchAll(/--fs-f[xy]\s*:\s*([^;}]+)/g)].map(m => m[1].trim());
  claim('Q3', op === 1 && bp === 1 && opL === 0 && assignL.length === 2 && assignL.every(v => v === 'inherit'),
    `object-position ${op} 條、background-position ${bp} 條（全在 focus.css）；元件 CSS 取景屬性 ${opL}、指派 --fs-f* ${assignL.length} 處且全是 inherit：[${assignL.join(',')}]`);
  const reg = [...focusCss.matchAll(/@property\s+--fs-f([xy])\s*\{([^}]*)\}/g)];
  claim('Q7s', reg.length === 2 && reg.every(m => /inherits:\s*false/.test(m[2]) && /initial-value:\s*50%/.test(m[2]) && /syntax:\s*"<percentage>"/.test(m[2])), `@property 兩軸都註冊 inherits:false、initial 50%、<percentage>：${reg.length} 條`);
  const forb = ['naturalWidth', 'naturalHeight', 'getBoundingClientRect', 'objectPosition', 'backgroundPosition', 'setProperty', '--fs-fx', '--fs-fy', 'fs-fx-', 'fs-fy-', '.style'];
  const hit = forb.filter(f => js.includes(f));
  claim('Q9', hit.length === 0, `元件 JS 不讀不寫取景：命中 [${hit.join(',')}]`);
  const rm = layoutCss.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?\})\s*\}/);
  claim('Q14', !!rm && /transition-duration:\s*\.01ms\s*!important/.test(rm[1]), `減少動態：條件逐字 (prefers-reduced-motion: reduce) 且把 transition-duration 壓到 .01ms：${!!rm}`);
  claim('Q1s', !/\sstyle\s*=/.test(kitHtml), `ui-kit 原始碼 0 個 style 屬性（原站首頁 page.html 有 ${(readFileSync('captures/ashgrove-focal/page.html', 'utf8').match(/\sstyle="/g) || []).length} 處）`);
}

// ── 頁面層 ──────────────────────────────────────────────────────
const VIEWS = [[1440, 900, false], [1280, 800, false], [1024, 768, false], [768, 1024, false], [767, 900, false], [390, 844, true], [1920, 1080, false]];
const MEASURE = String.raw`(() => {
  const S = ${JSON.stringify(SCENES)};
  const pct = (s, i) => { const p = s.split(' ')[i]; return p && p.endsWith('%') ? parseFloat(p) / 100 : NaN; };
  const own = el => { const x = (el.className.match(/(?:^|\s)fs-fx-(\d+)/) || [])[1], y = (el.className.match(/(?:^|\s)fs-fy-(\d+)/) || [])[1]; return [x == null ? 50 : +x, y == null ? 50 : +y]; };
  const out = [];
  const readers = [...document.querySelectorAll('img, [data-scene]')].filter(el => el.matches('img') ? getComputedStyle(el).objectFit === 'cover' : getComputedStyle(el).backgroundSize === 'cover');
  for (const el of readers) {
    const sc = el.dataset.scene || (el.getAttribute('src') || '').match(/scenes\/(\w+)\.svg/)?.[1]; const meta = S[sc]; if (!meta) continue;
    const cs = getComputedStyle(el); const isImg = el.matches('img');
    const pos = isImg ? cs.objectPosition : cs.backgroundPosition;
    const r = el.getBoundingClientRect();
    const nw = isImg ? el.naturalWidth : 1500, nh = isImg ? el.naturalHeight : 1000;
    const frame = el.closest('[data-frame]')?.dataset.frame || el.closest('[data-demo]')?.dataset.demo || '';
    const slide = el.closest('.fs-slide'); const visible = !slide || slide.getAttribute('aria-hidden') === 'false';
    const s = Math.max(r.width / nw, r.height / nh), ow = nw * s - r.width, oh = nh * s - r.height;
    const px = pct(pos, 0), py = pct(pos, 1);
    const f = meta.focal || [50, 50];
    const land = (ax, ay) => [(f[0] / 100 * nw * s - ow * ax), (f[1] / 100 * nh * s - oh * ay)];
    const [lx, ly] = land(px, py); const [cx, cy] = land(.5, .5);
    out.push({ sc, frame, isImg, visible, own: own(el), pos, px, py, x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height,
      lx, ly, cx, cy, rad: (meta.r || 0) * s, hasFocal: !!meta.focal });
  }
  return out;
})()`;
const inside = (m, x, y, r) => x - r >= -0.5 && y - r >= -0.5 && x + r <= m.w + 0.5 && y + r <= m.h + 0.5;
const EXCLUDE = new Set(['wrapper', 'none']);   // 刻意示範「焦點沒作用」的兩格（ui-kit 標 ❌／沒寫焦點）
const q4 = [], q5 = [], q5b = [], q6 = [], q6c = [], q10 = [], q11 = [];
for (const [w, h, mobile] of VIEWS) {
  await load(w, h, mobile);
  for (let t = 0; t < 3; t++) {
    if (t) { await ev(`FocusStep.show(document.querySelector('[data-demo=carousel]'), ${t})`); await sleep(120); }
    const ms = await ev(MEASURE);
    for (const m of ms) {
      if (t && !m.visible) continue;
      const tag = `${w}×${h}#${t} ${m.frame}/${m.sc}${m.isImg ? '' : '(bg)'}`;
      if (!t) q4.push([tag, Math.abs(m.px * 100 - m.own[0]) < .01 && Math.abs(m.py * 100 - m.own[1]) < .01, `${m.pos} vs class ${m.own}`]);
      if (EXCLUDE.has(m.frame) || !m.visible) continue;
      const f = SCENES[m.sc].focal;
      const pctOk = !f || (Math.abs(m.lx / m.w - f[0] / 100) < .005 && Math.abs(m.ly / m.h - f[1] / 100) < .005);
      q5.push([tag, inside(m, fin(m.lx), fin(m.ly), m.rad) && pctOk, `落點 (${(m.lx / m.w).toFixed(3)},${(m.ly / m.h).toFixed(3)}) r=${m.rad.toFixed(1)} 框 ${Math.round(m.w)}×${Math.round(m.h)}`]);
      if (f) q5b.push([tag, !inside(m, m.cx, m.cy, m.rad)]);
    }
    if (t) continue;
    // Q6：截圖上焦點那一格是主體中心的黑點；對照：同一框、焦點旁 2.5r 不可以是黑點
    for (const m of ms.filter(m => !EXCLUDE.has(m.frame) && m.visible && m.hasFocal)) {
      const X = m.x + m.lx, Y = m.y + m.ly;
      const dx = (m.lx + 2.5 * m.rad + 4 < m.w ? 1 : -1) * 2.5 * m.rad;
      const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: Math.max(0, X - 3), y: Math.max(0, Y - 3), width: 7, height: 7, scale: 1 } });
      const ctl = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: Math.max(0, X + dx - 3), y: Math.max(0, Y - 3), width: 7, height: 7, scale: 1 } });
      const px = await ev(`(async () => { const g = async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let dark = 0, yel = 0; for (let i = 0; i < d.length; i += 4) { if (Math.max(d[i], d[i + 1], d[i + 2]) < 50) dark++; else { const t = (d[i] * 242 + d[i + 1] * 193 + d[i + 2] * 78) / 101897; if (t <= 1.05 && Math.hypot(d[i] - 242 * t, d[i + 1] - 193 * t, d[i + 2] - 78 * t) < 40) yel++; } } return [dark, yel]; }; return [await g(${JSON.stringify(shot.result.data)}), await g(${JSON.stringify(ctl.result.data)})]; })()`);
      // 判準：黑點 ≥ 4 格，或「黑＋黃（含兩者的混色：離黑—黃線段 < 40）」≥ 40/49 格。
      //   第一版只認黑點：390 寬 square 框縮到 0.165 倍，黑點半徑 1.65px、7×7 只有 3 格暗（真主體）；第二版加「離黃 < 80」仍 3＋36 —— 剩下 10 格是黑點邊緣的黑黃混色。
      //   放寬後的鑑別力由 Q6c 保證：同一框、同一個 7×7、焦點旁 2.5r 必須「黑 < 4 且黃 < 10」（G-228③）
      //   第三版：黑—黃線段放寬後，band（H2 底色 #B7A58F 壓在深色遮罩下）的對照格也落在線段附近 ⇒ Q6c 紅 4 格（G-228②：放寬的方向就是鑑別力流失的方向）。
      //   ⇒ 兩種判準依「黑點在螢幕上的半徑」二選一，焦點格與對照格用同一種：黑點半徑 ≥ 3px 只認黑點；< 3px（黑點小到填不滿 7×7）才用線段
      const dotR = m.rad / SCENES[m.sc].r * 10, mode = dotR >= 3 ? 'dark' : 'seg';
      const subj = ([dk, yl]) => mode === 'dark' ? dk >= 4 : dk + yl >= 40, notSubj = ([dk, yl]) => mode === 'dark' ? dk < 4 : dk < 4 && yl < 10;
      q6.push([`${w}×${h} ${m.frame}/${m.sc} ${mode}`, subj(px[0]), `[${mode}] 焦點 7×7 黑 ${px[0][0]} 黃 ${px[0][1]}`]);
      q6c.push([`${w}×${h} ${m.frame}/${m.sc}`, notSubj(px[1]), `[${mode}] 對照 7×7 黑 ${px[1][0]} 黃 ${px[1][1]}`]);
    }
    const o = ORIG.widths[w]?.rows;
    if (o && o.length) {
      const ob = o.filter(r => r.kind === 'bg'), oc = o.find(r => r.kind === 'img' && /carousel/.test(r.cls));
      const fr = await ev(`(() => { const g = s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }; return { hero: g('[data-demo=hero]'), band: g('[data-demo=band]'), car: g('[data-demo=carousel]') }; })()`);
      const near = (a, b) => Math.abs(a - b) <= 2;
      q10.push([`${w}×${h} hero`, near(fr.hero[1], ob[0].h), `${fr.hero.join('×')} vs 原站 ${ob[0].w}×${ob[0].h}`]);
      q10.push([`${w}×${h} band`, near(fr.band[1], ob[1].h), `${fr.band.join('×')} vs 原站 ${ob[1].w}×${ob[1].h}`]);
      q10.push([`${w}×${h} carousel`, near(fr.car[1], oc.h) && near(fr.car[0], oc.w), `${fr.car.join('×')} vs 原站 ${oc.w}×${oc.h}`]);
    }
    const ov = await ev(`(() => { const bad = []; if (document.documentElement.scrollWidth > ${w}) bad.push('document ' + document.documentElement.scrollWidth); for (const el of document.querySelectorAll('body *')) { const o = getComputedStyle(el).overflowX; if ((o === 'auto' || o === 'scroll') && el.scrollWidth > el.clientWidth + 1) bad.push(el.className + ' ' + el.scrollWidth + '>' + el.clientWidth); } return bad; })()`);
    q11.push([`${w}`, ov.length === 0, ov.join('; ') || '無']);
  }
}
const sum = (idc, arr, label) => { const bad = arr.filter(a => !a[1]); claim(idc, arr.length > 0 && bad.length === 0, `${label} ${arr.length - bad.length}/${arr.length}${bad.length ? ' ｜ ' + bad.slice(0, 4).map(b => b[0] + ' ' + (b[2] || '')).join(' ｜ ') : ''}`); };
sum('Q4', q4, 'computed 取景＝自己身上的 class（沒有＝50% 50%）');
sum('Q5', q5, '主體整顆在框內、焦點落在框的同一個百分比（7 視窗 × 輪播 3 狀態，排除 ❌／沒寫焦點兩格）');
{ const cut = q5b.filter(a => a[1]); claim('Q5b', cut.length > 0, `鑑別力：同一批框改成 50% 50% 時主體被切 ${cut.length}/${q5b.length}（例：${cut.slice(0, 3).map(c => c[0]).join('、')}）`); }
sum('Q6', q6, `截圖：焦點那一格是主體（黑點半徑 ≥3px 認黑點 ≥4 格 ${q6.filter(a => a[0].endsWith('dark')).length} 個；<3px 認黑—黃線段 ≥40/49 ${q6.filter(a => a[0].endsWith('seg')).length} 個）`);
sum('Q6c', q6c, '對照：同框焦點旁 2.5r 不是主體（黑 <4 且黃 <10，判準有鑑別力）');
sum('Q10', q10, '框尺寸＝原站同視窗（±2px）');
sum('Q11', q11, '沒有橫向溢出（document＋overflow 容器）');

await load(1280, 800, false);
const misc = await ev(`(() => {
  const q = s => document.querySelector(s);
  const wrap = q('[data-frame=wrapper]'), wimg = wrap.querySelector('img');
  const yonly = q('[data-frame=y-only] img');
  const strip = q('[data-frame=strip]'), pin = strip.querySelector('[aria-hidden]:not(.fs-grid)');
  const sr = strip.getBoundingClientRect(), pr = pin.getBoundingClientRect();
  return {
    wrapVar: getComputedStyle(wrap).getPropertyValue('--fs-fx').trim(), wimgVar: getComputedStyle(wimg).getPropertyValue('--fs-fx').trim(), wimgPos: getComputedStyle(wimg).objectPosition,
    yonly: getComputedStyle(yonly).objectPosition,
    pin: [((pr.left + pr.width / 2) - sr.left) / sr.width, ((pr.top + pr.height / 2) - sr.top) / sr.height],
    styled: document.querySelectorAll('[style]').length,
  };
})()`);
claim('Q7', misc.wrapVar === '75%' && misc.wimgVar === '50%' && misc.wimgPos === '50% 50%', `class 放外框不往下傳：外框 --fs-fx ${misc.wrapVar}、裡面的圖 ${misc.wimgVar}／${misc.wimgPos}`);
claim('Q8', Math.abs(misc.pin[0] - .7) < .005 && Math.abs(misc.pin[1] - .1) < .005, `指示點自己 inherit 才拿得到：落在框的 (${misc.pin.map(v => Number.isFinite(v) ? v.toFixed(3) : String(v)).join(',')})，應為 (0.7,0.1)`);
claim('Q15', misc.yonly === '50% 10%', `只寫一軸：${misc.yonly}`);
claim('Q1', misc.styled === 0, `執行 JS 後頁面上有 style 屬性的元素 ${misc.styled}`);
const car = await ev(`(async () => { const root = document.querySelector('[data-demo=carousel]'); const st = () => [...root.querySelectorAll('.fs-slide')].map(s => s.getAttribute('aria-hidden') + (s.inert ? 'I' : '')).join(','); const a = st(); root.querySelector('.fs-ctl--next').click(); const b = st(); root.querySelector('.fs-ctl--prev').click(); root.querySelector('.fs-ctl--prev').click(); const c = st(); root.querySelectorAll('.fs-dots button')[1].click(); const d = st(); const cur = [...root.querySelectorAll('.fs-dots button')].map(b => b.getAttribute('aria-current')).join(','); return { a, b, c, d, cur }; })()`);
claim('Q13', car.a === 'false,trueI,trueI' && car.b === 'trueI,false,trueI' && car.c === 'trueI,trueI,false' && car.d === 'trueI,false,trueI' && car.cur === 'false,true,false', `輪播：${car.a} → next ${car.b} → prev×2 ${car.c} → dot2 ${car.d}（dots ${car.cur}）`);
const con = await ev(`(() => { const L = c => { const [r, g, b] = c.match(/[\\d.]+/g).map(Number).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }; const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }; const out = {}; for (const s of ['.fs-btn--pale', '.fs-btn--glaze', '.fs-announce', '.fs-story p', '.fs-note', '.fs-price s']) { const el = document.querySelector(s); const cs = getComputedStyle(el); let bg = cs.backgroundColor, p = el; while (/rgba\\(0, 0, 0, 0\\)|transparent/.test(bg) && p.parentElement) { p = p.parentElement; bg = getComputedStyle(p).backgroundColor; } out[s] = +cr(cs.color, bg).toFixed(2); } return out; })()`);
claim('Q12', Object.values(con).every(v => v >= 4.5), `對比 ≥ 4.5：${Object.entries(con).map(([k, v]) => k + ' ' + v).join('、')}`);

const okN = results.filter(Boolean).length;
console.log(`CLAIMS ${okN}/${results.length}`);
console.log(`REDS=${reds.join(',')}`);
kill(); process.exit(reds.length ? 1 : 0);
