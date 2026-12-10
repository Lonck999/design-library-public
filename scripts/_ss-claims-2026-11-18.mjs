#!/usr/bin/env node
/* _ss-claims-2026-11-18.mjs — scale-seam（device-hairline 第 2 份）主張腳本。1／2／3 倍各開一次 Chrome。
 *
 * 🔴 DPR 用 Chrome 啟動旗標 --force-device-scale-factor（G-216：CDP emulation 不影響邊框進位）。
 * 🔴 截圖一律整個視窗、captureBeyondViewport:false、先 scrollIntoView；像素用「視窗座標 × DPR」取（不用 clip ⇒ 沒有 G-214 文件座標問題；G-215 forced-colors 也會套到）。
 * 🔴 顏色比較一律畫到 canvas 讀 getImageData（G-212③）。
 * 🔴 元件邊緣在小數 CSS 位置時，Chrome 把盒子邊緣「四捨五入」到裝置像素格 ⇒ 邊緣那一排用 Math.round(edge × DPR)（第一版用 floor／ceil，
 *    9 條在 DPR1 量到元件外面那一排而假紅：序列 243 232 255 —— 243 是頁底、232 才是線）。
 * 主張：
 *   ①  實際套在 ::after 上的 scaleY × DPR ＝ 1；--ss-rule-scale ＝ 1
 *   ②  每條可見縫線（偽元素）：縮放 × 邊框寬 × DPR ＝ 1（hairline）或 DPR（rule），且 transform-origin 釘在線所在那一邊
 *   ③  真元件上的縫線（cell 下緣／組上下緣／form／grid 直橫／tabbar 上與直／dialog 上與直／navbar／Rule 兩種）：
 *       元件內側緊貼邊緣的裝置像素，hairline 恰 1 排（列）＝線色疊底色、其餘＝底色；rule 恰 DPR 排
 *   ④  （跨 DPR）所有 [data-seam]／[data-ring] 元素的寬高在 1／2／3 倍螢幕上相同（縫線不佔版面）
 *   ⑤  小數位置：白底上放 4 條縫線，起點 +0／.25／.5／.75；每條恰 1 排與底不同、且那排＝線色（±8）；
 *       反事實（原站寫法：scaleY(.5)＋中心原點）同樣量並印出；DPR2 必須 4/4 不合（_ss-orig-2 的現象在本頁重現）
 *   ⑥  縮排：無圖示的 cell 線從 16px 起、有圖示的從 52px 起（起點前 2px＝底、後 2px＝線）；
 *       最後一列不畫（底列中央＝單層線色，不是兩層疊出的深色）
 *   ⑦  環（outline 按鈕、搜尋框）：頂、底、右緣內側恰 1 排／列＝環色，下一排＝底
 *   ⑧  forced-colors（只在 DPR2 跑）：::after scaleY＝1、cell 下緣 2 排與底差距 ≥100、第 3 排＝底、跟非 forced 同點不同色
 *   ⑨  兩主題：控制項外框 vs container／page ≥3:1；內文、次要文字 ≥4.5；主按鈕字 ≥4.5；連結、品牌字、錯誤字 vs container ≥4.5
 *       （第一版沒量品牌字與錯誤字 —— audit-render 抓到深色確定鈕 2.94、錯誤字 4.32／3.27 才補）
 *   ⑩  tokens（hairline.css 除外）／components 去註解後無字面 scale(.5)／scaleX(.5)／scaleY(.5)／.5px／1 / 3
 *   ⑪  :focus-visible（Tab 鍵進入）外框 2px 實線
 *   ⑫  版面健全（代替看圖）：無水平溢出、.inline 子元素不重疊、所有 data-seam 元素有尺寸
 *   ⑬  Rule() 只收 hairline／rule，'0.5'／'.5px'／'thin' throw
 * 用法：node scripts/_ss-claims-2026-11-18.mjs [bundleDir]     環境變數 SS_DUMP=1 把每張視窗截圖存 /tmp/_ss-dump-*.png
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'scale-seam';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nOk = 0, nBad = 0;
const claim = (id, ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${id} ${msg}`); ok ? nOk++ : nBad++; };

/* ── ⑩ 靜態 ── */
{
  const files = [];
  for (const d of ['tokens', 'components']) for (const f of readdirSync(path.join(BD, d))) if (/\.(css|js)$/.test(f)) files.push(path.join(d, f));
  const bad = [];
  for (const f of files) {
    if (f === path.join('tokens', 'hairline.css')) continue;
    const src = readFileSync(path.join(BD, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of src.matchAll(/scale[XY]?\(\s*0?\.5\s*\)|(^|[^0-9.])0?\.5px|1px\s*\/\s*3|1\s*\/\s*3\b/g)) bad.push(`${f}: ${m[0].trim()}`);
  }
  claim('⑩', bad.length === 0 && files.length >= 4, bad.length ? '字面縮放／線寬：' + bad.join('、') : `${files.length} 檔去註解後無字面 scale(.5)／.5px／1/3`);
}
/* ── ⑬ ── */
{
  const api = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const tries = ['0.5', '.5px', 'thin'].map(w => { try { api.Rule({ weight: w }); return w + ' 沒擋'; } catch { return null; } }).filter(Boolean);
  let ok = false; try { ok = /data-seam-weight="rule"/.test(api.Rule({ weight: 'rule' })) && !/data-seam-weight/.test(api.Rule()); } catch {}
  claim('⑬', !tries.length && ok, tries.length ? tries.join('、') : 'Rule() 只收 hairline／rule，其餘 throw');
}

const server = http.createServer((req, res) => {
  const p = path.join(BD, decodeURIComponent(req.url.split('?')[0]));
  try { const b = readFileSync(p); res.writeHead(200, { 'content-type': p.endsWith('.css') ? 'text/css' : p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_KIT = `http://127.0.0.1:${server.address().port}/examples/ui-kit.html`;
let chrome = null, profile = null;
const killChrome = () => { try { chrome?.kill('SIGKILL'); } catch {} try { profile && rmSync(profile, { recursive: true, force: true }); } catch {} chrome = null; };
process.on('exit', () => { killChrome(); server.close(); });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { killChrome(); process.exit(1); });

/* 頁內 helper：合成色、取像素（window.__img 是最後一張截圖） */
const HELPERS = `(() => {
  window.__comp = (fg, bg) => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0,0,1,1); g.fillStyle = fg; g.fillRect(0,0,1,1); return [...g.getImageData(0,0,1,1).data].slice(0,3); };
  window.__var = (el, v) => getComputedStyle(el).getPropertyValue(v).trim();
  window.__dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
  window.__at = (dx, dy) => { const d = window.__img; if (dx < 0 || dy < 0 || dx >= d.width || dy >= d.height) return [-999,-999,-999]; const i = (dy * d.width + dx) * 4; return [d.data[i], d.data[i+1], d.data[i+2]]; };
  return true; })()`;

async function open(dsf) {
  const port = 9500 + Math.floor(Math.random() * 300);
  profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ss-'));
  chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--force-device-scale-factor=${dsf}`,
    '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
  let wsUrl;
  for (let i = 0; i < 60 && !wsUrl; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); wsUrl = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(250); }
  if (!wsUrl) throw new Error('no chrome');
  const sock = new WebSocket(wsUrl); await new Promise(r => sock.addEventListener('open', r));
  let id = 0; const pend = new Map();
  sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ error: 'timeout ' + method }); } }, 20000); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error'); return r.result?.result?.value; };
  await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url: URL_KIT }); await sleep(1200);
  await ev(HELPERS);
  return { send, ev, close: () => { try { sock.close(); } catch {} killChrome(); } };
}
async function shoot(cx, scrollExpr, tag) {
  await cx.ev(scrollExpr); await sleep(150);
  const b64 = (await cx.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).result.data;
  if (process.env.SS_DUMP) writeFileSync(`/tmp/_ss-dump-${tag}.png`, Buffer.from(b64, 'base64'));
  await cx.ev(`new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); window.__img = g.getImageData(0, 0, im.width, im.height); res(true); }; im.src = 'data:image/png;base64,${b64}'; })`);
}

/* 量一條縫線（元件內側）：side ∈ top|bottom|start|end */
const SEAM_PROBE = `(sel, side, idx, theme) => {
  const root = theme ? document.getElementById(theme) : document;
  const el = root.querySelectorAll(sel)[idx || 0]; if (!el) return { err: 'no ' + sel };
  const D = devicePixelRatio; const r = el.getBoundingClientRect();
  const bgEl = (() => { let e = el; while (e && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)') e = e.parentElement; return e; })();
  const bg = __comp(getComputedStyle(bgEl).backgroundColor, '#000');
  const lineCol = __var(el, '--ss-seam-color') || __var(el, '--ss-line');
  const exp = __comp(lineCol, getComputedStyle(bgEl).backgroundColor);
  const want = el.getAttribute('data-seam-weight') === 'rule' ? Math.round(D) : 1;
  const n = Math.round(D) * 3; const seq = [];
  const horiz = side === 'top' || side === 'bottom';
  const mid = horiz ? Math.floor((r.left + r.width * .7) * D) : Math.floor((r.top + r.height / 2) * D);
  for (let k = 0; k < n; k++) {
    let dx, dy;
    if (side === 'bottom') { dy = Math.round(r.bottom * D) - 1 - k; dx = mid; }
    if (side === 'top')    { dy = Math.round(r.top * D) + k; dx = mid; }
    if (side === 'end')    { dx = Math.round(r.right * D) - 1 - k; dy = mid; }
    if (side === 'start')  { dx = Math.round(r.left * D) + k; dy = mid; }
    seq.push(__at(dx, dy));
  }
  const isLine = seq.map(p => __dist(p, bg) > 4);
  const lineRows = isLine.filter(Boolean).length;
  const firstN = isLine.slice(0, want).every(Boolean) && !isLine.slice(want).some(Boolean);
  const colorOk = seq.slice(0, want).every(p => __dist(p, exp) <= 8);
  return { ok: firstN && colorOk && lineRows === want, lineRows, want, bg: bg.join(','), exp: exp.join(','), seq: seq.map(p => p[0]).join(' ') };
}`;

const runs = {};
for (const dsf of [1, 2, 3]) {
  const cx = await open(dsf);
  const R = runs[dsf] = {};
  /* ① —— calc(1 / 3) 在自訂屬性裡讀不到算出值，改讀實際套在 ::after 上的 matrix */
  const tok = await cx.ev(`(() => ({ dpr: devicePixelRatio, r: __var(document.documentElement, '--ss-rule-scale'), hs: getComputedStyle(document.querySelector('.ss-cell'), '::after').transform }))()`);
  const mScale = tok.hs.match(/matrix\(([^)]+)\)/); const sy = mScale ? +mScale[1].split(',')[3] : NaN;
  claim(`① DPR${dsf}`, Math.abs(sy * dsf - 1) < 0.01 && tok.r === '1' && tok.dpr === dsf, `dpr=${tok.dpr} cell ::after scaleY=${sy.toFixed(4)} × DPR = ${(sy * dsf).toFixed(3)}；--ss-rule-scale=${tok.r}`);

  /* ② */
  const two = await cx.ev(`(() => { const D = devicePixelRatio; const bad = []; let n = 0;
    for (const el of document.querySelectorAll('[data-seam]')) { const sides = el.getAttribute('data-seam').split(/\\s+/);
      for (const s of sides) { const pe = (s === 'top' || s === 'start') ? '::before' : '::after'; const p = getComputedStyle(el, pe); if (p.display === 'none' || p.content === 'none') continue; n++;
        const m = p.transform.match(/matrix\\(([^)]+)\\)/); if (!m) { bad.push(el.className + pe + ' 無 transform'); continue; } const v = m[1].split(',').map(Number);
        const k = (s === 'top' || s === 'bottom') ? v[3] : v[0]; const bw = parseFloat(p['border' + ({top:'Top',bottom:'Bottom',start:'Left',end:'Right'})[s] + 'Width']);
        const want = el.getAttribute('data-seam-weight') === 'rule' ? D : 1; const got = k * bw * D;
        const o = p.transformOrigin.split(' ').map(parseFloat); const len = (s === 'top' || s === 'bottom') ? parseFloat(p.height) : parseFloat(p.width);
        const oOk = s === 'top' ? o[1] === 0 : s === 'bottom' ? Math.abs(o[1] - len) < .01 : s === 'start' ? o[0] === 0 : Math.abs(o[0] - len) < .01;
        if (Math.abs(got - want) > .01 || !oOk) bad.push(el.className.split(' ')[0] + pe + ' 裝置像素=' + got.toFixed(3) + '（要 ' + want + '）origin=' + p.transformOrigin); } }
    return { n, bad }; })()`);
  claim(`② DPR${dsf}`, two.n >= 40 && !two.bad.length, `${two.n} 條可見縫線` + (two.bad.length ? '；不合：' + two.bad.slice(0, 4).join('；') : '全部 hairline＝1／rule＝DPR 裝置像素、原點釘在該邊'));

  /* ③ */
  const targets = [
    ['.ss-cell', 'bottom', 0], ['.ss-group__body', 'top', 0], ['.ss-group__body', 'bottom', 0], ['.ss-form-item', 'bottom', 0],
    ['.ss-grid__item', 'end', 0], ['.ss-grid__item', 'top', 3], ['.ss-tabbar', 'top', 0], ['.ss-tabbar__item', 'start', 1],
    ['.ss-actions', 'top', 0], ['.ss-actions__btn--confirm', 'start', 0], ['.ss-navbar', 'bottom', 0],
  ];
  const fails = []; let okN = 0;
  for (const theme of ['light', 'dark']) for (const [sel, side, idx] of targets) {
    await shoot(cx, `document.getElementById('${theme}').querySelectorAll('${sel}')[${idx}].scrollIntoView({ block: 'center' })`, `${dsf}-${theme}-${sel.replace(/\W/g, '')}-${side}`);
    const r = await cx.ev(`(${SEAM_PROBE})('${sel}', '${side}', ${idx}, '${theme}')`);
    if (r.ok) okN++; else fails.push(`${theme} ${sel}[${idx}] ${side}: 線 ${r.lineRows} 排（要 ${r.want}）底 ${r.bg} 預期 ${r.exp} 序列 ${r.seq}`);
  }
  for (const id of ['w-hair', 'w-rule']) {
    await shoot(cx, `document.getElementById('${id}').scrollIntoView({ block: 'center' })`, `${dsf}-${id}`);
    const r = await cx.ev(`(${SEAM_PROBE})('#${id} .ss-rule', 'bottom', 0, null)`);
    if (r.ok) okN++; else fails.push(`${id}: 線 ${r.lineRows} 排（要 ${r.want}）序列 ${r.seq}`);
  }
  claim(`③ DPR${dsf}`, !fails.length, `${okN}/${targets.length * 2 + 2} 條` + (fails.length ? '；' + fails.slice(0, 3).join('；') : '：hairline 恰 1 排、rule 恰 DPR 排，顏色＝線色疊底'));

  /* ④ 收集尺寸 */
  R.sizes = await cx.ev(`[...document.querySelectorAll('[data-seam], [data-ring]')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width * 100) / 100, Math.round(r.height * 100) / 100]; })`);

  /* ⑤ 小數位置 fixture */
  await cx.ev(`(() => { const box = document.createElement('div'); box.id = 'ss-frac'; box.style.cssText = 'position:fixed;left:0;top:0;width:600px;height:400px;background:#fff;z-index:9999';
    const st = document.createElement('style'); st.textContent = '#ss-frac .cf::after{transform:scaleY(.5)!important;transform-origin:50% 50%!important}'; document.head.append(st);
    [0, .25, .5, .75].forEach((o, i) => { for (const [j, cls] of [[0, ''], [1, 'cf']]) { const e = document.createElement('div'); e.setAttribute('data-seam', 'bottom'); e.className = cls; e.style.cssText = 'position:absolute;left:' + (20 + j * 200) + 'px;width:150px;height:30px;top:' + (20 + i * 60 + o) + 'px'; box.append(e); } });
    document.body.append(box); return true; })()`);
  await shoot(cx, 'window.scrollTo(0, 0)', `${dsf}-frac`);
  const frac = await cx.ev(`(() => { const D = devicePixelRatio; const exp = __comp(getComputedStyle(document.documentElement).getPropertyValue('--ss-line').trim(), '#fff'); const out = [];
    for (const [i, o] of [0, .25, .5, .75].entries()) for (const j of [0, 1]) { const top = 20 + i * 60 + o, bottom = top + 30; const dx = Math.round((20 + j * 200 + 75) * D);
      const rows = []; for (let y = Math.floor((bottom - 3) * D); y < Math.ceil((bottom + 3) * D); y++) { const p = __at(dx, y); if (__dist(p, [255,255,255]) > 4) rows.push(p[0]); }
      out.push({ o, j, rows, ok: rows.length === 1 && Math.abs(rows[0] - exp[0]) <= 8 }); }
    return { exp: exp[0], out }; })()`);
  const mine = frac.out.filter(x => x.j === 0), cf = frac.out.filter(x => x.j === 1);
  const cfBad = cf.filter(x => !x.ok).length;
  R.cf = cf.map(x => `+${x.o}:[${x.rows.join(' ')}]`).join(' ');
  claim(`⑤ DPR${dsf}`, mine.every(x => x.ok) && (dsf === 2 ? cfBad === 4 : true), `本份 ${mine.map(x => `+${x.o}:[${x.rows.join(' ')}]`).join(' ')}（線色 ${frac.exp}）｜反事實（scaleY(.5)＋中心原點）${R.cf} ⇒ ${cfBad}/4 不合` + (dsf === 2 ? '（DPR2 要 4/4 不合）' : ''));
  await cx.ev(`document.getElementById('ss-frac').remove()`);

  /* ⑥ 縮排與末列 */
  const six = [];
  for (const theme of ['light', 'dark']) {
    for (const [idx, from] of [[0, 16], [2, 52]]) {
      await shoot(cx, `document.getElementById('${theme}').querySelectorAll('.ss-cell')[${idx}].scrollIntoView({ block: 'center' })`, `${dsf}-${theme}-indent${idx}`);
      const r = await cx.ev(`(() => { const D = devicePixelRatio; const el = document.getElementById('${theme}').querySelectorAll('.ss-cell')[${idx}]; const r = el.getBoundingClientRect(); const dy = Math.round(r.bottom * D) - 1;
        const bg = __comp(getComputedStyle(el).backgroundColor, '#000'); const exp = __comp(__var(el, '--ss-line'), getComputedStyle(el).backgroundColor);
        const before = __at(Math.floor((r.left + ${from} - 2) * D), dy), after = __at(Math.floor((r.left + ${from} + 2) * D), dy);
        return { ok: __dist(before, bg) <= 4 && __dist(after, exp) <= 8, before: before[0], after: after[0], bg: bg[0], exp: exp[0] }; })()`);
      if (!r.ok) six.push(`${theme} cell[${idx}] 起點 ${from}px：前 ${r.before}（底 ${r.bg}）後 ${r.after}（線 ${r.exp}）`);
    }
    await shoot(cx, `document.getElementById('${theme}').querySelectorAll('.ss-cell')[3].scrollIntoView({ block: 'center' })`, `${dsf}-${theme}-last`);
    const last = await cx.ev(`(() => { const D = devicePixelRatio; const el = document.getElementById('${theme}').querySelectorAll('.ss-cell')[3]; const r = el.getBoundingClientRect();
      const exp = __comp(__var(el, '--ss-line'), getComputedStyle(el).backgroundColor); const p = __at(Math.floor((r.left + r.width / 2) * D), Math.round(r.bottom * D) - 1);
      const two = __comp(__var(el, '--ss-line'), 'rgb(' + exp.join(',') + ')');
      return { ok: __dist(p, exp) <= 6 && __dist(p, two) > 6, p: p[0], exp: exp[0], two: two[0] }; })()`);
    if (!last.ok) six.push(`${theme} 末列底排 ${last.p}（單層 ${last.exp}／兩層 ${last.two}）`);
  }
  claim(`⑥ DPR${dsf}`, !six.length, six.length ? six.join('；') : '兩主題：無圖示線從 16px、有圖示從 52px 起；末列只有組的下緣一層');

  /* ⑦ 環 */
  const seven = [];
  for (const theme of ['light', 'dark']) for (const sel of ['.ss-btn--outline', '.ss-search']) {
    await shoot(cx, `document.getElementById('${theme}').querySelector('${sel}').scrollIntoView({ block: 'center' })`, `${dsf}-${theme}-ring${sel.replace(/\W/g, '')}`);
    const r = await cx.ev(`(() => { const D = devicePixelRatio; const el = document.getElementById('${theme}').querySelector('${sel}'); const r = el.getBoundingClientRect();
      let e = el; while (e && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)') e = e.parentElement; const bg = __comp(getComputedStyle(e).backgroundColor, '#000');
      const ring = __comp(__var(el, '--ss-ring-color'), getComputedStyle(e).backgroundColor);
      const cx_ = Math.floor((r.left + r.width / 2) * D), cy = Math.floor((r.top + r.height / 2) * D);
      const t0 = __at(cx_, Math.round(r.top * D)), t1 = __at(cx_, Math.round(r.top * D) + 1), b0 = __at(cx_, Math.round(r.bottom * D) - 1), b1 = __at(cx_, Math.round(r.bottom * D) - 2);
      const e0 = __at(Math.round(r.right * D) - 1, cy), e1 = __at(Math.round(r.right * D) - 2, cy);
      const ok = [t0, b0, e0].every(p => __dist(p, ring) <= 10) && [t1, b1, e1].every(p => __dist(p, bg) <= 6);
      return { ok, s: [t0, t1, b0, b1, e0, e1].map(p => p[0]).join(' '), ring: ring[0], bg: bg[0] }; })()`);
    if (!r.ok) seven.push(`${theme} ${sel}：頂/次 底/次 右/次 = ${r.s}（環 ${r.ring} 底 ${r.bg}）`);
  }
  claim(`⑦ DPR${dsf}`, !seven.length, seven.length ? seven.join('；') : '外框按鈕、搜尋框：頂、底、右內側恰 1 排／列＝環色');

  if (dsf === 1) {
    /* ⑨ */
    const nine = await cx.ev(`(() => { const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }; const out = []; let ok = true;
      for (const t of ['light', 'dark']) { const s = document.getElementById(t); const v = n => __var(s, n);
        const cont = __comp(v('--ss-container'), '#000'), page = __comp(v('--ss-page'), '#000');
        const rows = [['control/container', __comp(v('--ss-line-control'), v('--ss-container')), cont, 3], ['control/page', __comp(v('--ss-line-control'), v('--ss-page')), page, 3],
          ['text/container', __comp(v('--ss-text'), v('--ss-container')), cont, 4.5], ['text-2/container', __comp(v('--ss-text-2'), v('--ss-container')), cont, 4.5], ['text-2/page', __comp(v('--ss-text-2'), v('--ss-page')), page, 4.5],
          ['on-brand/brand', __comp(v('--ss-on-brand'), '#000'), __comp(v('--ss-brand'), '#000'), 4.5], ['link/container', __comp(v('--ss-link'), v('--ss-container')), cont, 4.5],
          ['brand-text/container', __comp(v('--ss-brand-text'), v('--ss-container')), cont, 4.5], ['error/container', __comp(v('--ss-error'), v('--ss-container')), cont, 4.5]];
        for (const [n, a, b, min] of rows) { const c = cr(a, b); if (c < min) ok = false; out.push(t + ' ' + n + ' ' + c.toFixed(2)); } }
      return { ok, out }; })()`);
    claim('⑨', nine.ok, nine.out.join('、'));

    /* ⑪ */
    let fv = null;
    for (let i = 0; i < 60 && !fv; i++) {
      await cx.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await cx.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      fv = await cx.ev(`(() => { const a = document.activeElement; if (!a || !a.classList.contains('ss-btn')) return null; const s = getComputedStyle(a); return { w: s.outlineWidth, st: s.outlineStyle, fv: a.matches(':focus-visible') }; })()`);
    }
    claim('⑪', !!(fv && fv.fv && fv.w === '2px' && fv.st === 'solid'), fv ? `Tab 進入 .ss-btn：outline ${fv.w} ${fv.st}` : 'Tab 60 次沒落在按鈕上');

    /* ⑫ */
    const tw = await cx.ev(`(() => { const ov = document.documentElement.scrollWidth - document.documentElement.clientWidth; const bad = [];
      for (const g of document.querySelectorAll('.inline')) { const k = [...g.children].map(c => c.getBoundingClientRect()); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i], b = k[j]; if (a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5) bad.push('重疊 ' + i + '/' + j); } }
      const zero = [...document.querySelectorAll('[data-seam], [data-ring]')].filter(e => { const r = e.getBoundingClientRect(); return !r.width || !r.height; }).length;
      return { ov, bad, zero, n: document.querySelectorAll('[data-seam], [data-ring]').length }; })()`);
    claim('⑫', tw.ov <= 0 && !tw.bad.length && !tw.zero && tw.n >= 40, `水平溢出 ${tw.ov}px、.inline 重疊 ${tw.bad.length}、無尺寸 ${tw.zero}／${tw.n} 個縫線元素`);
  }

  /* ⑧ forced-colors（DPR2） */
  if (dsf === 2) {
    await shoot(cx, `document.getElementById('light').querySelector('.ss-cell').scrollIntoView({ block: 'center' })`, `2-normal-cell`);
    const before = await cx.ev(`(() => { const D = devicePixelRatio; const r = document.getElementById('light').querySelector('.ss-cell').getBoundingClientRect(); return __at(Math.floor((r.left + r.width * .7) * D), Math.round(r.bottom * D) - 1); })()`);
    await cx.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] }); await sleep(300);
    await shoot(cx, `document.getElementById('light').querySelector('.ss-cell').scrollIntoView({ block: 'center' })`, `2-forced-cell`);
    const f = await cx.ev(`(() => { const D = devicePixelRatio; const el = document.getElementById('light').querySelector('.ss-cell'); const r = el.getBoundingClientRect(); const x = Math.floor((r.left + r.width * .7) * D), y = Math.round(r.bottom * D) - 1;
      const bg = __at(x, y - 6); const rows = [0, 1, 2].map(k => __at(x, y - k)); const m = getComputedStyle(el, '::after').transform.match(/matrix\\(([^)]+)\\)/);
      return { mq: matchMedia('(forced-colors: active)').matches, sy: m ? +m[1].split(',')[3] : (getComputedStyle(el, '::after').transform === 'none' ? 1 : null), bg, rows }; })()`);
    const d = p => Math.hypot(p[0] - f.bg[0], p[1] - f.bg[1], p[2] - f.bg[2]);
    const ok = f.mq && f.sy === 1 && d(f.rows[0]) >= 100 && d(f.rows[1]) >= 100 && d(f.rows[2]) < 6 && Math.hypot(...f.rows[0].map((v, i) => v - before[i])) > 20;
    claim('⑧ DPR2', ok, `forced=${f.mq} ::after scaleY=${f.sy}；底 ${f.bg.join('/')}、下緣三排 ${f.rows.map(p => p.join('/')).join(' ')}；非 forced 時同點 ${before.join('/')}`);
    await cx.send('Emulation.setEmulatedMedia', { features: [] });
  }
  cx.close();
}
/* ④ 跨 DPR */
{
  const a = runs[1].sizes, b = runs[2].sizes, c = runs[3].sizes; const diff = [];
  for (let i = 0; i < a.length; i++) for (const [k, s] of [[2, b], [3, c]]) if (!s[i] || Math.abs(s[i][0] - a[i][0]) > .01 || Math.abs(s[i][1] - a[i][1]) > .01) diff.push(`#${i} DPR1 ${a[i]} vs DPR${k} ${s[i]}`);
  claim('④', a.length === b.length && a.length === c.length && !diff.length && a.length >= 40, `${a.length} 個縫線／環元素` + (diff.length ? '；尺寸隨 DPR 變：' + diff.slice(0, 3).join('；') : ' 在 1／2／3 倍螢幕上寬高完全相同'));
}
console.log(`\n主張 ${nOk}/${nOk + nBad}`);
process.exit(nBad ? 1 : 0);
