#!/usr/bin/env node
/* _qg-claims-2026-11-27.mjs — quorum-grid（count-adaptive 第 1 份）主張驗證
 *
 * 用法：node scripts/_qg-claims-2026-11-27.mjs [bundle 目錄，預設 bundles/quorum-grid]
 *   負向控制把 scratch 副本的路徑傳進來（repo 受測檔不動）。
 *
 * 🔴 數量＝例頁／檔案實數（G-221）：count.css 的 :has 分支 7 條（bento 剛好 1～5、輪播 :only-child、麵包屑 ≥5）；例頁 bento 7 區（1～7 張，data-bento="N"）、輪播 2 個（data-rail="1"／"4"）、麵包屑 3 組（data-crumbs="2"／"3"／"6"）＋頁首 1 組（3 層）。
 * 🔴 找元素一律用 data-bento／data-rail／data-crumbs（不在植入清單裡的鉤子，G-225①）；不用 .qg-bento 之外的受測 class 當選擇器。
 * 🔴 預期值來自 captures/bento-count/_bc-orig.json（原站同視窗、同張數的盒高），不寫死（G-225④）。
 * 原站對照：bento 寬 1344（1440 視窗、頁距 3rem）／350（390 視窗、頁距 1.25rem）＝本例頁同寬。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const DIR = path.resolve(process.argv[2] || 'bundles/quorum-grid');
const ORIG = JSON.parse(readFileSync('captures/bento-count/_bc-orig.json', 'utf8'));
const results = [];
const claim = (id, ok, msg) => { results.push({ id, ok: !!ok, msg }); console.log(`${ok ? '✓' : '✗'} ${id} ${msg}`); };
const safe = async (id, fn) => { try { await fn(); } catch (e) { claim(id, false, 'RUN ' + e.message.slice(0, 160)); } };

/* ── 靜態：CSS 檔文字 ── */
const cssFiles = [];
const walkDir = d => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walkDir(p); else if (p.endsWith('.css')) cssFiles.push(p); } };
walkDir(DIR);
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const COUNTRE = /:(nth-child|nth-last-child|only-child|nth-of-type|nth-last-of-type|only-of-type|first-child|last-child)\b/;
await safe('Q1', async () => {
  const hits = cssFiles.filter(f => COUNTRE.test(strip(readFileSync(f, 'utf8')))).map(f => path.relative(DIR, f));
  claim('Q1', hits.length === 1 && hits[0] === path.join('tokens', 'count.css'), `數量／位置偽類只出現在 tokens/count.css（實際：${hits.join(', ') || '無'}）`);
});
await safe('Q2', async () => {
  const sc = strip(readFileSync(path.join(DIR, 'tokens/scale.css'), 'utf8'));
  const tok = (sc.match(/--qg-wide-at:\s*([\d.]+em)/) || [])[1];
  const meds = cssFiles.flatMap(f => [...strip(readFileSync(f, 'utf8')).matchAll(/@media[^{]*width\s*>=\s*([\d.]+em)/g)].map(m => m[1]));
  const origCond = [...new Set(ORIG.B3.rules.filter(r => /hri-bento-box:has/.test(r.sel)).flatMap(r => r.conds))];
  const origEm = (origCond.join(' ').match(/width >= ([\d.]+em)/) || [])[1];
  claim('Q2', tok && meds.length >= 1 && meds.every(m => m === tok) && tok === origEm, `寬度門檻 token=${tok}、@media=${[...new Set(meds)].join('/')}、原站 bento 寬模板條件=${origEm}`);
});

/* ── 瀏覽器 ── */
const srv = http.createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(req.url.split('?')[0]));
  try { const b = readFileSync(p); res.writeHead(200, { 'content-type': p.endsWith('.css') ? 'text/css' : p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-qgc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let mid = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++mid; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval'); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
const load = async (w, h, media = []) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, ...media] });
  await send('Page.navigate', { url: BASE + '/examples/ui-kit.html' }); await sleep(900);
};

const BENTO = String.raw`(() => [...document.querySelectorAll('[data-bento]')].map(sec => {
  const n = +sec.dataset.bento, box = sec.querySelector('.qg-bento'), br = box.getBoundingClientRect();
  const rs = [...box.children].map(c => { const r = c.getBoundingClientRect(); return { x: r.x - br.x, y: r.y - br.y, w: r.width, h: r.height }; });
  let overlap = 0; for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) { const A = rs[a], B = rs[b]; if (A.x < B.x + B.w - 1 && B.x < A.x + A.w - 1 && A.y < B.y + B.h - 1 && B.y < A.y + A.h - 1) overlap++; }
  const zero = rs.filter(r => r.w < 2 || r.h < 2).length;
  const outside = rs.filter(r => r.x < -1 || r.y < -1 || r.x + r.w > br.width + 1 || r.y + r.h > br.height + 1).length;
  let order = true; for (let k = 1; k < rs.length; k++) { const p = rs[k - 1], q = rs[k]; if (q.y + 1 < p.y && q.x <= p.x) order = false; }
  return { n, rs: rs.map(r => [r.x, r.y, r.w, r.h].map(Math.round).join(',')), kids: rs.length, w: Math.round(br.width), h: Math.round(br.height), areas: getComputedStyle(box).gridTemplateAreas, overlap, zero, outside, order };
}))()`;

const normAreas = s => (s || '').replace(/"/g, '').trim().split(/\s{2,}|"\s*"/).join('|');
const origH = (w, n) => (ORIG[`B2@${w}`] || []).find(s => s.n === n)?.h;
const origA = (w, n) => (ORIG[`B2@${w}`] || []).find(s => s.n === n)?.areas;

for (const [vw, ow] of [[1440, 1440], [390, 390]]) {
  await load(vw, 900);
  const B = await ev(BENTO);
  await safe(`Q3@${vw}`, async () => {
    const bad = B.filter(b => b.overlap || b.zero || b.outside || b.kids !== b.n);
    claim(`Q3@${vw}`, B.length === 7 && !bad.length, `7 區 bento（1～7 張）每格不重疊、不為 0、不出盒、張數＝例頁標示（壞：${bad.map(b => b.n + ':' + b.overlap + '/' + b.zero + '/' + b.outside).join(' ') || '無'}；原站 6／7 張 overlap=${(ORIG[`B2@${ow}`] || []).filter(s => s.n >= 6).map(s => s.overlap).join('／')}）`);
  });
  await safe(`Q4@${vw}`, async () => {
    // 盒高與原站同張數同視窗相同（±2px）；例外清單＝刻意改的（寬層 1、3 張；6／7 張原站是壞的不比）
    const fixed = vw === 1440 ? [1, 3] : [];
    const rows = B.filter(b => b.n <= 5).map(b => ({ n: b.n, me: b.h, orig: origH(ow, b.n), fixed: fixed.includes(b.n) }));
    const bad = rows.filter(r => !r.fixed && Math.abs(r.me - r.orig) > 2);
    claim(`Q4@${vw}`, rows.length === 5 && !bad.length && B[0].w === (vw === 1440 ? 1344 : 350), `盒寬 ${B[0].w}；1～5 張盒高 ${rows.map(r => r.n + ':' + r.me + (r.fixed ? '(改)' : '') + '/' + r.orig).join(' ')}（本份/原站）`);
  });
  await safe(`Q5@${vw}`, async () => {
    // 剛好 N 張的模板與原站同字串（窄層 1、2 張原站是單欄字串 "a"／"a" "b"，本份補成 2 欄 —— 比對時把重複的字母收成一個）
    const squash = s => normAreas(s).split('|').map(r => [...new Set(r.split(/\s+/))].join(' ')).join('|');
    const rows = B.filter(b => b.n >= 2 && b.n <= 5).map(b => ({ n: b.n, me: squash(b.areas), orig: squash(origA(ow, b.n)) }));
    const bad = rows.filter(r => r.me !== r.orig);
    claim(`Q5@${vw}`, rows.length === 4 && !bad.length, `2～5 張模板＝原站（壞：${bad.map(r => r.n + ' ' + r.me + ' ≠ ' + r.orig).join('；') || '無'}）`);
  });
  await safe(`Q6@${vw}`, async () => {
    // 6～11 張：在頁上複製第 7 區的磚組出 N 張（例頁只放到 7）；量 ① 照 DOM 順序 ② 沒有重疊 ③ 每一列從 0 排到盒子右緣（最後一列不留空格）
    const r = await ev(String.raw`(() => { const src = document.querySelector('[data-bento="7"] .qg-bento'); const out = [];
      for (let n = 6; n <= 11; n++) { const b = src.cloneNode(false); const kids = [...src.children]; for (let k = 0; k < n; k++) b.appendChild(kids[k % kids.length].cloneNode(true));
        const host = document.createElement('div'); host.setAttribute('data-stress', n); host.appendChild(b); src.parentElement.after(host);
        const br = b.getBoundingClientRect(); const rs = [...b.children].map(c => { const q = c.getBoundingClientRect(); return { x: Math.round(q.x - br.x), y: Math.round(q.y - br.y), w: Math.round(q.width), h: Math.round(q.height) }; });
        let overlap = 0; for (let a = 0; a < rs.length; a++) for (let c = a + 1; c < rs.length; c++) { const A = rs[a], B = rs[c]; if (A.x < B.x + B.w - 1 && B.x < A.x + A.w - 1 && A.y < B.y + B.h - 1 && B.y < A.y + A.h - 1) overlap++; }
        let order = true; for (let k = 1; k < rs.length; k++) { const P = rs[k - 1], Q = rs[k]; if (Q.y + 1 < P.y || (Math.abs(Q.y - P.y) <= 1 && Q.x < P.x)) order = false; }
        const tail = rs.slice(1); const lastY = Math.max(...tail.map(t => t.y)); const lastRow = tail.filter(t => Math.abs(t.y - lastY) <= 1);
        const fill = Math.min(...lastRow.map(t => t.x)) <= 1 && Math.abs(Math.max(...lastRow.map(t => t.x + t.w)) - Math.round(br.width)) <= 1;
        out.push({ n, overlap, order, fill, last: lastRow.map(t => t.x + '+' + t.w).join(' ') }); host.remove(); }
      return out; })()`);
    const bad = r.filter(x => x.overlap || !x.order || !x.fill);
    claim(`Q6@${vw}`, r.length === 6 && !bad.length, `6～11 張：不重疊、照 DOM 順序、最後一列從左排到右緣（${r.map(x => x.n + ':' + (x.fill ? '滿' : '空[' + x.last + ']') + (x.overlap ? '疊' + x.overlap : '')).join(' ')}）`);
  });
  await safe(`Q7@${vw}`, async () => {
    const r = await ev(String.raw`(() => ['1','4'].map(k => { const s = document.querySelector('[data-rail="' + k + '"]'), t = s.querySelector('ul'), nav = t.nextElementSibling, li = t.firstElementChild;
      return { k, nav: getComputedStyle(nav).display, liW: Math.round(li.getBoundingClientRect().width), tW: Math.round(t.clientWidth) }; }))()`);
    const one = r[0], four = r[1];
    claim(`Q7@${vw}`, one.nav === 'none' && one.liW === one.tW && four.nav === 'flex' && four.liW < four.tW, `輪播 1 張：導航 ${one.nav}、卡寬 ${one.liW}=軌道 ${one.tW}；4 張：導航 ${four.nav}、卡寬 ${four.liW}<${four.tW}`);
  });
  await safe(`Q8@${vw}`, async () => {
    const r = await ev(String.raw`(() => ['2','3','6'].map(k => { const ol = document.querySelector('[data-crumbs="' + k + '"] ol');
      return { k, vis: [...ol.children].map((li, i) => getComputedStyle(li).display !== 'none' ? i : null).filter(x => x !== null), after0: getComputedStyle(ol.children[0], '::after').content, before: [...ol.children].map(li => getComputedStyle(li, '::before').content) }; }))()`);
    const want = vw === 1440 ? { 2: [0, 1], 3: [0, 1, 2], 6: [0, 4, 5] } : { 2: [0], 3: [1], 6: [4] };
    const ok = r.every(x => JSON.stringify(x.vis) === JSON.stringify(want[x.k]));
    const gap = r.find(x => x.k === '6').after0;
    const back = r.map(x => x.before[x.vis[0]]);
    const okMark = vw === 1440 ? /…/.test(gap) && back.every(b => b === 'none') : back.every(b => /‹/.test(b));
    claim(`Q8@${vw}`, ok && okMark, `麵包屑顯示的項 ${r.map(x => x.k + ':[' + x.vis + ']').join(' ')}（要 ${JSON.stringify(want)}）；6 層第一項 ::after=${gap}；返回記號 ${back.join('/')}`);
  });
  await safe(`Q9@${vw}`, async () => {
    const r = await ev(String.raw`(() => { const cw = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
      const boxes = [...document.querySelectorAll('*')].filter(e => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowX) && !e.matches('.qg-rail__track'); }).map(e => e.scrollWidth - e.clientWidth).filter(d => d > 1);
      return { d: sw - cw, inner: boxes.length }; })()`);
    claim(`Q9@${vw}`, r.d <= 0 && r.inner === 0, `沒有橫向溢出（document ${r.d}px、內部捲動容器 ${r.inner} 個溢出；輪播軌道刻意橫捲除外）`);
  });
}

/* ── 數量分支：每個 :has(…:last-child) 規則只寫自訂屬性；不在 @media 裡；剛好 N 張只命中一條 ── */
await load(1440, 900);
await safe('Q10', async () => {
  const r = await ev(String.raw`(() => { const out = { has: 0, nonCustom: [], inMedia: 0, countInMedia: [] };
    const RE = /:(nth-child|nth-last-child|only-child|first-child|last-child)/;
    const walk = (rs, inM) => { for (const x of rs) {
      if (x.styleSheet) { walk(x.styleSheet.cssRules, inM); continue; }
      if (x.constructor.name === 'CSSMediaRule') { walk(x.cssRules, true); continue; }
      if (x.selectorText) {
        if (/:has\(/.test(x.selectorText)) { out.has++; const props = [...x.style]; const bad = props.filter(p => !p.startsWith('--')); if (bad.length) out.nonCustom.push(x.selectorText + ' ' + bad.join(',')); }
        if (inM && RE.test(x.selectorText)) out.countInMedia.push(x.selectorText);
      }
      if (x.cssRules) walk(x.cssRules, inM);
    } };
    for (const s of document.styleSheets) walk(s.cssRules, false);
    return out; })()`);
  claim('Q10', r.has === 7 && !r.nonCustom.length && !r.countInMedia.length, `:has 數量分支 ${r.has} 條（＝count.css 實數 7：bento 剛好 1～5 共 5、輪播 1、麵包屑 1）全只寫自訂屬性（違規 ${r.nonCustom.length}）、@media 裡的數量偽類 ${r.countInMedia.length} 條`);
});
await safe('Q11', async () => {
  const r = await ev(String.raw`(() => { const rules = []; const walk = rs => { for (const x of rs) { if (x.styleSheet) { walk(x.styleSheet.cssRules); continue; } if (x.selectorText && /^\.qg-bento:has\(> :nth-child\(\d\):last-child\)$/.test(x.selectorText)) rules.push(x.selectorText); if (x.cssRules) walk(x.cssRules); } };
    for (const s of document.styleSheets) walk(s.cssRules);
    return [...document.querySelectorAll('[data-bento]')].map(sec => ({ n: +sec.dataset.bento, hit: rules.filter(s => sec.querySelector(':scope > ' + s.replace('.qg-bento', '.qg-bento'))).length })); })()`);
  const bad = r.filter(x => x.n <= 5 ? x.hit !== 1 : x.hit !== 0);
  claim('Q11', !bad.length, `剛好 N 張只命中一條「剛好 N」分支、6＋張命中 0 條（${r.map(x => x.n + ':' + x.hit).join(' ')}）`);
});
await safe('Q12', async () => {
  const r = await ev(String.raw`(() => { const L = c => { const m = c.match(/[\d.]+/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [.2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]), m[3] ?? 1]; };
    const bg = el => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; const a = (c.match(/[\d.]+/g) || []).map(Number); if (a.length === 3 || (a.length === 4 && a[3] > 0.5)) return c; } return 'rgb(255,255,255)'; };
    const bad = []; let n = 0;
    for (const el of document.querySelectorAll('body *')) { if (el.closest('.qg-tile__scene')) continue; const t = [...el.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()); if (!t) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const fg = L(cs.color)[0], b = L(bg(el))[0]; const cr = (Math.max(fg, b) + .05) / (Math.min(fg, b) + .05); const fs = parseFloat(cs.fontSize), wt = +cs.fontWeight; const large = fs >= 24 || (fs >= 18.66 && wt >= 700); n++;
      if (cr < (large ? 3 : 4.5)) bad.push(el.tagName + '.' + el.className + ' ' + cr.toFixed(2)); }
    return { n, bad: bad.slice(0, 6), nb: bad.length }; })()`);
  claim('Q12', r.nb === 0 && r.n > 50, `可見文字 ${r.n} 處對比達 WCAG AA（大字 3）；不足 ${r.nb}：${r.bad.join('；')}`);
});
await load(1440, 900, [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await safe('Q13', async () => {
  const r = await ev(`getComputedStyle(document.querySelector('[data-comp="button"]')).transitionDuration`);
  claim('Q13', /^0s(, 0s)*$/.test(r), `reduced-motion 下按鈕 transition ${r}`);
});

/* ── JS：元件不數、不收數量參數 ── */
await safe('Q14', async () => {
  const src = readFileSync(path.join(DIR, 'components/components.bundle.js'), 'utf8');
  const win = {}; new Function('window', 'module', src)(win, undefined);
  const Q = win.QuorumGrid; let threw = 0;
  for (const k of ['layout', 'count', 'columns', 'variant', 'template']) { try { Q.Bento({ tiles: [{}], [k]: 3 }); } catch { threw++; } }
  const outs = [1, 2, 3, 5, 6, 9].map(n => Q.Bento({ tiles: Array.from({ length: n }, () => ({})) }));
  const tiles = outs.map(o => (o.match(/class="qg-tile[ "]/g) || []).length);
  const numCls = outs.flatMap(o => [...o.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/))).filter(c => /\d/.test(c));
  const noLen = !/tiles\.length|\.length\s*[<>=]/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/items\.length - 1/, ''));
  claim('Q14', threw === 5 && JSON.stringify(tiles) === '[1,2,3,5,6,9]' && !numCls.length && noLen, `數量參數 5/5 throw（${threw}）；1～9 張輸出張數 ${tiles}；含數字的 class ${numCls.length} 個；程式不讀 tiles.length（${noLen}）`);
});

const reds = results.filter(r => !r.ok).map(r => r.id);
console.log(`\n${results.length - reds.length}/${results.length} 通過`);
console.log('REDS=' + reds.join(','));
kill();
process.exit(reds.length ? 1 : 0);
