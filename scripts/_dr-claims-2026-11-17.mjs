#!/usr/bin/env node
/* _dr-claims-2026-11-17.mjs — device-rule（device-hairline 第 1 份）主張實測。
 *
 * 🔴 DPR 一律用 Chrome 啟動旗標 --force-device-scale-factor（1／2／3 各開一次 Chrome）。
 *    CDP Emulation.setDeviceMetricsOverride 的 deviceScaleFactor **不影響**邊框進位（2026-11-17 實測，見 _hair-live 檔頭）。
 * 🔴 截圖：先 scrollIntoView，clip 用文件座標（rect + scrollX/Y，G-214），captureBeyondViewport: false（G-215）。
 * 🔴 顏色比較一律畫到 canvas 讀 getImageData（G-212③）。
 * DR_DUMP=1 ⇒ 把 ⑤⑧ 的量測區存成 /tmp/_dr-dump-*.png 供看圖。
 *
 * 主張（全部在 1／2／3 倍螢幕各量一次，除非註明）：
 *   ①  --dr-hairline × DPR ≈ 1 裝置像素；--dr-rule × DPR ≈ DPR
 *   ②  每個 [data-line=hairline] 元素的非 0 邊框 × DPR ≈ 1
 *   ③  每個 [data-line=rule] 元素（hr ＋ header）邊框 × DPR ≈ DPR
 *   ④  Frame：::before 內縮 × DPR ≈ 1，且 ＝ ::after 的 inset ＋ 框線寬（底色剛好從框線內緣開始）
 *   ⑤  （DPR1、DPR3；框起點 +0／.25／.5／.75 四位置）Frame 頂邊第一排 ＝ 頁底疊線色、下一排 ＝ 面板底 —— 反事實（::before inset .5px）至少一位置不合
 *   ⑥  Avatar：box-shadow spread × DPR ≈ 1，且盒子仍是 24×24（環不佔版面）
 *   ⑦  Badge ring：::after padding × DPR ≈ 1，且 ::after top ＝ −padding（環貼在徽章外緣）
 *   ⑧  （DPR2）forced-colors：髮絲線回到 1 CSS px；卡片頂邊像素與卡片內部亮度差 ≥ 100（線看得見）；並且畫面 ≠ 非 forced
 *   ⑨  兩個主題：控制項外框 vs 底／面板 ≥ 3:1；內文 vs 底 ≥ 4.5；muted vs 面板 ≥ 4.5
 *   ⑩  （靜態）tokens／components 去掉註解後，hairline.css 以外不得出現字面 .5px／0.5px／1px / 3
 *   ⑪  :focus-visible 外框 ≥ 2 CSS px（不是髮絲線）
 *   ⑬  （node）Rule() 的 weight 只收 hairline／rule，自訂值 throw
 *   ⑫  版面健全（代替看圖）：.inline 子元素兩兩不重疊、卡片無水平溢出、所有 data-line 元素有尺寸
 *
 * 用法：node scripts/_dr-claims-2026-11-17.mjs [bundleDir]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BD = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/device-rule'));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const claim = (id, ok, msg) => { results.push({ id, ok, msg }); console.log(`${ok ? '✓' : '✗'} ${id}  ${msg}`); };
const near = (a, b, tol = 0.06) => Math.abs(a - b) <= tol;

/* ── ⑩ 靜態檢查（不需要瀏覽器）── */
{
  const files = [];
  for (const d of ['tokens', 'components']) for (const f of readdirSync(path.join(BD, d))) if (/\.(css|js)$/.test(f)) files.push(path.join(d, f));
  const bad = [];
  for (const f of files) {
    if (f === path.join('tokens', 'hairline.css')) continue;
    const src = readFileSync(path.join(BD, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of src.matchAll(/(^|[^0-9.])(0?\.5px|1px\s*\/\s*3)/g)) bad.push(`${f}: ${m[2]}`);
  }
  claim('⑩', bad.length === 0 && files.length >= 4, bad.length ? '字面髮絲線值：' + bad.join('、') : `${files.length} 檔去註解後無字面 .5px`);
}

/* ── ⑬ 元件不收自訂線寬（node 直接 require）── */
{
  const { createRequire } = await import('node:module');
  const api = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const tries = ['0.5px', '1px', 'thin'].map(w => { try { api.Rule({ weight: w }); return w + ' 沒擋'; } catch { return null; } }).filter(Boolean);
  let okRule = false; try { okRule = /var\(--dr-rule\)/.test(api.Rule({ weight: 'rule' })) && /var\(--dr-hairline\)/.test(api.Rule()); } catch {}
  claim('⑬', !tries.length && okRule, tries.length ? tries.join('、') : 'Rule() 只收 hairline／rule，其餘 throw');
}

/* ── 靜態伺服器 ── */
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

async function open(dsf) {
  const port = 9450 + Math.floor(Math.random() * 300);
  profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-dr-'));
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
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await send('Page.navigate', { url: URL_KIT }); await sleep(1200);
  return { send, ev, close: () => { try { sock.close(); } catch {} killChrome(); } };
}

/* 截一塊區域（文件座標）並在頁內用 canvas 讀出 RGBA 陣列（每列中間那一欄的像素） */
async function columnPixels(cx, sel, side, dsf, tag) {
  const box = await cx.ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })()`);
  await sleep(150);
  const clip = { x: box.x + box.w / 2 - 2, y: (side === 'top' ? box.y - 2 : box.y + box.h - 6), width: 4, height: 8, scale: 1 };
  const shot = await cx.send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: false });
  const b64 = shot.result.data;
  if (process.env.DR_DUMP) writeFileSync(`/tmp/_dr-dump-${tag}-dsf${dsf}.png`, Buffer.from(b64, 'base64'));
  return cx.ev(`new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
     const col = Math.floor(im.width / 2); const out = []; for (let y = 0; y < im.height; y++) out.push([...g.getImageData(col, y, 1, 1).data]); res({ w: im.width, h: im.height, rows: out }); }; im.src = 'data:image/png;base64,${b64}'; })`);
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lum = p => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];

/* 頁內：把 CSS 顏色（含 alpha）疊在另一個顏色上，回傳 RGB（canvas，G-212③） */
const COMPOSITE = `(fg, bg) => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0,0,1,1); g.fillStyle = fg; g.fillRect(0,0,1,1); return [...g.getImageData(0,0,1,1).data].slice(0,3); }`;
const CONTRAST = `(a, b) => { const L = p => { const s = p.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126*s[0] + .7152*s[1] + .0722*s[2]; }; const x = L(a), y = L(b); return (Math.max(x,y) + .05) / (Math.min(x,y) + .05); }`;

for (const dsf of [1, 2, 3]) {
  const cx = await open(dsf);
  const m = await cx.ev(`(() => {
    const dpr = devicePixelRatio;
    const probe = v => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;top:0;left:0;height:4px;width:' + v; document.body.append(d); const w = d.getBoundingClientRect().width; d.remove(); return w; };
    const bw = (el, pe) => { const cs = getComputedStyle(el, pe); return ['Top','Right','Bottom','Left'].map(s => cs['border'+s+'Style'] === 'none' ? 0 : parseFloat(cs['border'+s+'Width'])); };
    const hair = [...document.querySelectorAll('[data-line="hairline"]')].filter(el => !el.matches('.dr-list__row:last-child')).map(el => ({ c: el.className, w: bw(el) }));
    const lastRows = [...document.querySelectorAll('.dr-list__row:last-child')].map(el => bw(el).every(x => x === 0));
    const rule = [...document.querySelectorAll('[data-line="rule"], .dr-header')].map(el => ({ c: el.className, w: bw(el) }));
    const frames = [...document.querySelectorAll('.dr-frame')].map(el => { const b = getComputedStyle(el, '::before'), a = getComputedStyle(el, '::after'); return { bt: parseFloat(b.top), bl: parseFloat(b.left), at: parseFloat(a.top), abw: parseFloat(a.borderTopWidth) }; });
    const avatars = [...document.querySelectorAll('.dr-avatar')].map(el => { const s = getComputedStyle(el).boxShadow; const n = s.match(/-?[0-9.]+px/g) || []; const r = el.getBoundingClientRect(); return { spread: parseFloat(n[3] || 'NaN'), w: r.width, h: r.height, raw: s }; });
    const rings = [...document.querySelectorAll('.dr-badge--ring')].map(el => { const a = getComputedStyle(el, '::after'); return { pad: parseFloat(a.paddingTop), top: parseFloat(a.top), content: a.content }; });
    return { dpr, hair: probe('var(--dr-hairline)'), rule: probe('var(--dr-rule)'), hairEls: hair, lastRows, ruleEls: rule, frames, avatars, rings };
  })()`);
  const D = m.dpr;
  claim(`① DPR${dsf}`, D === dsf && near(m.hair * D, 1) && near(m.rule * D, D), `hairline=${m.hair}px（×${D}=${(m.hair * D).toFixed(3)}）rule=${m.rule}px`);
  const hairBad = m.hairEls.filter(e => { const nz = e.w.filter(x => x > 0); return !nz.length || nz.some(x => !near(x * D, 1)); });
  claim(`② DPR${dsf}`, m.hairEls.length >= 15 && !hairBad.length && m.lastRows.length >= 2 && m.lastRows.every(Boolean), `${m.hairEls.length} 個 hairline 元素（另 ${m.lastRows.length} 個清單末列無分隔線：${m.lastRows.every(Boolean)}）${hairBad.length ? '；不合：' + hairBad.slice(0, 3).map(e => e.c + ' ' + e.w.join('/')).join('、') : ' 全部 1 裝置像素'}`);
  const ruleBad = m.ruleEls.filter(e => { const nz = e.w.filter(x => x > 0); return !nz.length || nz.some(x => !near(x * D, D)); });
  claim(`③ DPR${dsf}`, m.ruleEls.length >= 2 && !ruleBad.length, `${m.ruleEls.length} 個 rule 元素${ruleBad.length ? '；不合：' + ruleBad.map(e => e.c + ' ' + e.w.join('/')).join('、') : ` 全部 ${D} 裝置像素`}`);
  const frBad = m.frames.filter(f => !(near(f.bt * D, 1) && near(f.bl * D, 1) && near(f.at + f.abw, f.bt, 0.02)));
  claim(`④ DPR${dsf}`, m.frames.length >= 2 && !frBad.length, `${m.frames.length} 個 frame：` + m.frames.map(f => `before.inset=${f.bt} after.inset+框=${(f.at + f.abw).toFixed(4)}`).join('；'));
  const avBad = m.avatars.filter(a => !(near(a.spread * D, 1) && a.w === 24 && a.h === 24));
  claim(`⑥ DPR${dsf}`, m.avatars.length >= 2 && !avBad.length, m.avatars.map(a => `spread=${a.spread} ${a.w}×${a.h}`).join('；'));
  const rgBad = m.rings.filter(r => !(near(r.pad * D, 1) && near(r.top, -r.pad, 0.02) && r.content !== 'none'));
  claim(`⑦ DPR${dsf}`, m.rings.length >= 2 && !rgBad.length, m.rings.map(r => `pad=${r.pad} top=${r.top}`).join('；'));

  /* ⑪ 焦點 */
  const fo = await cx.ev(`(() => [...document.querySelectorAll('.dr-btn, .dr-input')].slice(0, 4).map(el => { el.focus({ focusVisible: true }); const cs = getComputedStyle(el); return { c: el.className, w: parseFloat(cs.outlineWidth), s: cs.outlineStyle, fv: el.matches(':focus-visible') }; }))()`);
  claim(`⑪ DPR${dsf}`, fo.length >= 4 && fo.every(f => f.fv && f.w >= 2 && f.s !== 'none'), fo.map(f => `${f.c.split(' ').pop()} ${f.w}px ${f.s} fv=${f.fv}`).join('；'));

  if (dsf === 1) {
    /* ⑤ 見下方（DPR1 與 DPR3 都量） */
    /* ⑨ 對比（兩主題） */
    const con = await cx.ev(`(() => { const comp = ${COMPOSITE}; const cr = ${CONTRAST}; const out = {};
      for (const id of ['theme-dark', 'theme-light']) { const s = getComputedStyle(document.getElementById(id)); const v = n => s.getPropertyValue(n).trim();
        const bg = comp(v('--dr-bg'), '#000'), panel = comp(v('--dr-panel'), '#000');
        out[id] = { ctrlBg: cr(comp(v('--dr-line-control'), v('--dr-bg')), bg), ctrlPanel: cr(comp(v('--dr-line-control'), v('--dr-panel')), panel), text: cr(comp(v('--dr-text'), v('--dr-bg')), bg), muted: cr(comp(v('--dr-muted'), v('--dr-panel')), panel) }; }
      return out; })()`);
    const conOk = Object.values(con).every(c => c.ctrlBg >= 3 && c.ctrlPanel >= 3 && c.text >= 4.5 && c.muted >= 4.5);
    claim('⑨', conOk, Object.entries(con).map(([k, c]) => `${k} 控制項/底 ${c.ctrlBg.toFixed(2)} 控制項/面板 ${c.ctrlPanel.toFixed(2)} 內文 ${c.text.toFixed(2)} muted/面板 ${c.muted.toFixed(2)}`).join('；'));

    /* ⑫ 版面健全 */
    const lay = await cx.ev(`(() => { const bad = [];
      for (const row of document.querySelectorAll('.inline')) { const k = [...row.children].map(e => e.getBoundingClientRect());
        for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i], b = k[j]; const ov = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)); if (ov > 1) bad.push('重疊 ' + i + '/' + j); } }
      for (const c of document.querySelectorAll('.dr-card, .dr-frame, .dr-list__row')) if (c.scrollWidth > c.clientWidth + 1) bad.push('溢出 ' + c.className);
      const els = document.querySelectorAll('[data-line]'); for (const e of els) { const r = e.getBoundingClientRect(); if (!r.width || !r.height && e.tagName !== 'HR') bad.push('無尺寸 ' + e.className); if (r.right > innerWidth + 1) bad.push('超出視窗 ' + e.className); }
      return { n: els.length, bad }; })()`);
    claim('⑫', lay.n >= 20 && !lay.bad.length, `${lay.n} 個 data-line 元素${lay.bad.length ? '；' + lay.bad.slice(0, 4).join('、') : '，無重疊／溢出'}`);
  }

  if (dsf === 1 || dsf === 3) {
    /* ⑤ 像素：Frame 頂邊。框起點放在 y + 0／.25／.5／.75（CSS px）四個位置各量一次（_dr-snap 實測：問題只在特定小數位置出現）。
       判準：由上往下第一個「不是頁底」的裝置像素排 ＝ 頁底疊線色（Δ≤3），下一排 ＝ 面板底（Δ≤3）。
       反事實：::before inset 改字面 .5px ⇒ 至少一個位置必須不合（DPR1：底色滑進框線那排；DPR3：框線與底色之間露出一排頁底）。 */
    const cols = await cx.ev(`(() => { const s = getComputedStyle(document.querySelector('#theme-dark')); return { bg: s.getPropertyValue('--dr-bg').trim(), line: s.getPropertyValue('--dr-line-strong').trim(), raised: s.getPropertyValue('--dr-raised').trim() }; })()`);
    const bgPx = await cx.ev(`(${COMPOSITE})(${JSON.stringify(cols.bg)}, '#000')`);
    const expectRing = await cx.ev(`(${COMPOSITE})(${JSON.stringify(cols.line)}, ${JSON.stringify(cols.bg)})`);
    const fillPx = await cx.ev(`(() => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = ${JSON.stringify(cols.raised)}; g.fillRect(0,0,1,1); g.fillStyle = '#ffffff05'; g.fillRect(0,0,1,1); return [...g.getImageData(0,0,1,1).data].slice(0,3); })()`);
    const judge = px => { const i = px.rows.findIndex(p => dist(p, bgPx) > 3); if (i < 0) return { ok: false, s: '找不到框線' };
      const ring = px.rows[i], next = px.rows[i + 1]; return { ok: dist(ring, expectRing) <= 3 && dist(next, fillPx) <= 3, s: `${ring.slice(0, 3)}→${next.slice(0, 3)}` }; };
    const run = async (cf) => { const out = [];
      if (cf) await cx.ev(`(() => { const s = document.createElement('style'); s.id = 'cf'; s.textContent = '.dr-frame::before{inset:.5px !important}'; document.head.append(s); })()`);
      for (const off of [0, .25, .5, .75]) { await cx.ev(`document.querySelector('#theme-dark .dr-frame').style.top = '${off}px'`); await sleep(120);
        out.push({ off, ...judge(await columnPixels(cx, '#theme-dark .dr-frame', 'top', dsf, `frame${cf ? '-cf' : ''}-${off}`)) }); }
      await cx.ev(`(() => { document.getElementById('cf')?.remove(); document.querySelector('#theme-dark .dr-frame').style.top = ''; })()`);
      return out; };
    const base = await run(false), cf = await run(true);
    claim(`⑤ DPR${dsf}`, base.every(r => r.ok) && cf.some(r => !r.ok),
      `期望 框${expectRing}→底${fillPx}；token：` + base.map(r => `+${r.off} ${r.ok ? '✓' : '✗'}${r.s}`).join(' ') + '；反事實 .5px：' + cf.map(r => `+${r.off} ${r.ok ? '✓' : '✗'}${r.s}`).join(' '));
  }

  if (dsf === 2) {
    /* ⑧ forced-colors */
    const plain = await columnPixels(cx, '#theme-dark .dr-card', 'top', dsf, 'card');
    await cx.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'dark' }] }); await sleep(300);
    const fm = await cx.ev(`(() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;height:4px;width:var(--dr-hairline)'; document.body.append(d); const w = d.getBoundingClientRect().width; d.remove();
      return { mq: matchMedia('(forced-colors: active)').matches, hair: w, card: parseFloat(getComputedStyle(document.querySelector('.dr-card')).borderTopWidth) }; })()`);
    const forced = await columnPixels(cx, '#theme-dark .dr-card', 'top', dsf, 'card-forced');
    // clip 以 CSS px 計、scale 1 ⇒ PNG 是 DPR 倍；卡片頂邊在 CSS y=2 ⇒ 第 4 排起；內部取第 12 排
    const edge = forced.rows[4], inside = forced.rows[12];
    const differs = forced.rows.some((p, i) => dist(p, plain.rows[i]) > 30);
    claim('⑧ DPR2', fm.mq && near(fm.hair, 1) && near(fm.card, 1) && Math.abs(lum(edge) - lum(inside)) >= 100 && differs,
      `forced=${fm.mq} hairline=${fm.hair}px card 框=${fm.card}px／頂邊 ${edge.slice(0, 3)} vs 內部 ${inside.slice(0, 3)}（亮度差 ${Math.abs(lum(edge) - lum(inside)).toFixed(0)}）／畫面≠非 forced：${differs}`);
  }
  cx.close();
}

const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} 通過` + (fail.length ? '　✗ ' + fail.map(r => r.id).join(' ') : ''));
process.exit(fail.length ? 1 : 0);
