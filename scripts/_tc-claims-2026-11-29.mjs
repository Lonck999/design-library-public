#!/usr/bin/env node
/* _tc-claims-2026-11-29.mjs — tally-column（count-adaptive 第 2 份）核心主張
 *
 * 用法：node scripts/_tc-claims-2026-11-29.mjs [bundle 目錄]   （預設 bundles/tally-column；負向控制傳 scratch 副本）
 * 量 examples/ui-kit.html（1280×900，light）：
 *   幾何（每個 .tc-links；寬層＝頁上 section[data-n]、中寬＝[data-frame=mid]、窄＝[data-frame=narrow]）
 *     C1  沒有任何兩個盒子重疊（頭條文字、頭條圖、每則次要新聞）
 *     C2  欄數：寬 1／2 則＝2 欄、≥3 則＝6 軌；中寬一律 2 欄；窄 1 欄
 *     C3  最後一列補滿：在頭條圖下方的每一列，最左＝0、最右＝容器寬（±2）
 *     C4  跨滿的次要新聞改左圖右文（圖右緣 ≤ 文字左緣、兩者頂端對齊）
 *     C10 寬層 ≥3 則：沒有一則次要新聞的圖比第 2 則（一般寬）的圖高；每一則的圖左緣都落在外層 6 軌的某條格線上
 *     C5  只有 1 則：文字與圖上下置中（中心差 < 2px）；≥2 則：文字頂＝圖頂
 *     C6  寬層 ≥3 則：第 2 則在頭條文字欄下（填文字欄空白）、第 3 則起全在圖下方；4 → 7 則只多一列（H7−H4 ≤ 該列最高＋gap，頁上量）
 *     C7  中寬跨滿那一則的高 ≤ 同區非跨滿那幾則的高（原站跨滿那則 430 ＝ 其他 280 的 1.5 倍）
 *     C9  每張圖 16:9（看圖第二意見說紅白條紋那張比隔壁高 7px —— 量）
 *     C8  與原站同寬逐點相同：中寬 650 只有 1 則 cols＝「326px 300px」（_sc-orig S2@1440 W=650 N=1）
 *   靜態（CSSOM ＋ 原始碼）
 *     S1  結構偽類只出現在 tokens/count.css（其他 css 檔、ui-kit 行內 style 皆 0）
 *     S2  count.css 裡帶結構偽類的規則只宣告自訂屬性
 *     S3  @container／@media 裡沒有任何帶結構偽類的規則；count.css 只有兩條 @container 且門檻＝30rem／43.75rem（原站 480px／700px）
 *     S4  JS：Standard({count}) 等 FORBIDDEN 參數全部 throw；原始碼（去註解）除了 SCENES.length（圖的輪替）沒有 .length；輸出 class 不含數字／lead／single／grid／count
 *     S5  對比：muted、accent、text、ink 對白底 ≥ 4.5
 *     S6  有 @media (prefers-reduced-motion: reduce)、裡面真的把 transition-duration 壓到 0.01ms
 * 🔴 --self-test：data: 頁兩個盒子重疊 ⇒ C1 的 overlap 函式回 1；不重疊回 0
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const BUNDLE = path.resolve(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) || 'bundles/tally-column');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-tcc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--allow-file-access-from-files',
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {}
    await sleep(300);
  }
  throw new Error('no chrome');
}
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { err: r.result.exceptionDetails.exception?.description?.slice(0, 300) }; return r.result?.result?.value; };
async function nav(url, wait = 1200) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url }); await sleep(wait);
}

const OVERLAP = String.raw`const overlap = rs => { let n = 0; for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) { const A = rs[a], B = rs[b]; if (A.x < B.x + B.w - 1 && B.x < A.x + A.w - 1 && A.y < B.y + B.h - 1 && B.y < A.y + A.h - 1) n++; } return n; };`;

if (process.argv.includes('--self-test')) {
  await nav('data:text/html,' + encodeURIComponent('<div id=a style="position:absolute;left:0;top:0;width:50px;height:50px"></div><div id=b style="position:absolute;left:40px;top:40px;width:50px;height:50px"></div><div id=c style="position:absolute;left:200px;top:0;width:50px;height:50px"></div>'), 500);
  const r = await ev(`(() => { ${OVERLAP} const R = id => { const q = document.getElementById(id).getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; }; return [overlap([R('a'), R('b')]), overlap([R('a'), R('c')])]; })()`);
  const ok = r?.[0] === 1 && r?.[1] === 0;
  console.log(ok ? '✓ self-test overlap（重疊 1、不重疊 0）' : '✗ self-test', JSON.stringify(r)); kill(); process.exit(ok ? 0 : 1);
}

const GEO = String.raw`(() => { ${OVERLAP}
  const rel = (el, o) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left - o.left), y: Math.round(r.top - o.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right - o.left), b: Math.round(r.bottom - o.top) }; };
  return [...document.querySelectorAll('.tc-links')].map(L => {
    const host = L.closest('[data-n]'); const o = L.getBoundingClientRect();
    const st = [...L.children];
    const lt = rel(st[0].querySelector('.tc-story__text'), o), lm = rel(st[0].querySelector('.tc-story__media'), o);
    const sec = st.slice(1).map(s => { const b = rel(s, o); const t = rel(s.querySelector('.tc-story__text'), o), m = rel(s.querySelector('.tc-story__media'), o); return { ...b, full: Math.abs(b.w - o.width) < 2, horiz: m.r <= t.x + 1 && Math.abs(t.y - m.y) < 2, mx: m.x, pich: Math.round(s.querySelector('.tc-pic').getBoundingClientRect().height) }; });
    return { n: st.length, frame: host.dataset.frame || 'wide', W: Math.round(o.width), H: Math.round(o.height), cgap: parseFloat(getComputedStyle(L).columnGap), cols: getComputedStyle(L).gridTemplateColumns, ncols: getComputedStyle(L).gridTemplateColumns.split(' ').length,
      lt, lm, sec, overlap: overlap([lt, lm, ...sec]) };
  });
})()`;

const STAT = String.raw`(() => {
  const STRUCT = /:(first|last|only|nth)-(child|of-type)|:nth-(last-)?(child|of-type)/;
  const out = { byFile: {}, nonCustom: [], inCond: [], conds: [], rm: false };
  const walk = (rules, file, cond) => { for (const r of rules) {
    const nm = r.constructor.name;
    if (nm === 'CSSImportRule') { const f = r.href.split('/').slice(-2).join('/'); walk(r.styleSheet.cssRules, f, null); continue; }
    if (nm === 'CSSContainerRule' || nm === 'CSSMediaRule') {
      const c = (nm === 'CSSContainerRule' ? '@container ' + r.containerName + ' ' + r.containerQuery : '@media ' + r.conditionText);
      out.conds.push({ file, c }); if (/^@media \(prefers-reduced-motion: reduce\)$/.test(c) && [...r.cssRules].some(x => x.style && /^0\.01ms/.test(x.style.transitionDuration))) out.rm = true;
      walk(r.cssRules, file, c); continue;
    }
    if (!r.selectorText) continue;
    if (STRUCT.test(r.selectorText)) {
      out.byFile[file] = (out.byFile[file] || 0) + 1;
      if (cond) out.inCond.push({ file, cond, sel: r.selectorText });
      const props = [...r.style]; const bad = props.filter(p => !p.startsWith('--'));
      if (bad.length) out.nonCustom.push({ file, sel: r.selectorText.slice(0, 90), bad });
    }
  } };
  for (const s of document.styleSheets) walk(s.cssRules, s.href ? s.href.split('/').slice(-1)[0] : 'inline', null);
  const inlineStyle = [...document.querySelectorAll('[style]')].map(e => e.getAttribute('style')).join(' ');
  out.inlineStruct = STRUCT.test(inlineStyle) || [...document.querySelectorAll('style')].some(s => STRUCT.test(s.textContent));
  const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  out.colors = Object.fromEntries(['--tc-bg', '--tc-muted', '--tc-accent', '--tc-text', '--tc-ink'].map(n => [n, v(n)]));
  return out;
})()`;

const results = []; const R = (id, ok, msg) => { results.push({ id, ok }); console.log(`${ok ? '✓' : '✗'} ${id} ${msg}`); };

await nav('file://' + path.join(BUNDLE, 'examples/ui-kit.html'));
const geo = await ev(GEO);
if (!Array.isArray(geo)) { console.log('✗ RUN', JSON.stringify(geo)); kill(); process.exit(2); }
const expCols = g => g.frame === 'narrow' ? 1 : g.frame === 'mid' ? 2 : (g.n >= 3 ? 6 : 2);
for (const g of geo) {
  const tag = `${g.frame}/${g.n}`;
  R(`C1@${tag}`, g.overlap === 0, `重疊 ${g.overlap}`);
  R(`C2@${tag}`, g.ncols === expCols(g), `欄 ${g.ncols}（預期 ${expCols(g)}）${g.cols}`);
  if (g.frame !== 'narrow' && g.n >= 2) {
    const below = g.sec.filter(s => s.y >= g.lm.b - 1);
    const rows = {}; for (const s of below) (rows[s.y] ||= []).push(s);
    const bad = Object.entries(rows).filter(([, rs]) => Math.min(...rs.map(s => s.x)) > 1 || Math.abs(Math.max(...rs.map(s => s.r)) - g.W) > 2);
    R(`C3@${tag}`, bad.length === 0, `圖下方 ${Object.keys(rows).length} 列、沒補滿 ${bad.length} 列`);
    const fulls = g.sec.filter(s => s.full);
    R(`C4@${tag}`, fulls.every(s => s.horiz), `跨滿 ${fulls.length} 則、左圖右文 ${fulls.filter(s => s.horiz).length}`);
  }
  if (g.frame !== 'narrow') {
    const ct = g.lt.y + g.lt.h / 2, cm = g.lm.y + g.lm.h / 2;
    if (g.n === 1) R(`C5@${tag}`, Math.abs(ct - cm) < 2, `單則置中：文字中心 ${ct}／圖中心 ${cm}`);
    else R(`C5@${tag}`, Math.abs(g.lt.y - g.lm.y) < 2, `≥2 則頂對齊：文字頂 ${g.lt.y}／圖頂 ${g.lm.y}`);
  }
  if (g.frame === 'wide' && g.n >= 3) { const s2 = g.sec[0], rest = g.sec.slice(1); R(`C6@${tag}`, s2.x === 0 && s2.r <= g.lt.r + 1 && s2.y >= g.lt.b && rest.every(s => s.y >= g.lm.b - 1), `第 2 則在頭條文字欄下（x ${s2.x}、右緣 ${s2.r}≤${g.lt.r}）、第 3 則起全在圖下方（圖底 ${g.lm.b}，最上 ${Math.min(...rest.map(s => s.y))}）`); }
  if (g.frame === 'wide' && g.n >= 3) {
    const ref = g.sec[0].pich, big = g.sec.filter(s => s.pich > ref + 1);
    // 格線＝外層 6 軌每一軌的起點（從 computed grid-template-columns 與 column-gap 算，不寫死）
    const tr = g.cols.split(' ').map(parseFloat); const xs = []; tr.reduce((x, w) => { xs.push(x); return x + w + g.cgap; }, 0);
    const off = g.sec.filter(s => !xs.some(x => Math.abs(x - s.mx) <= 1));
    R(`C10@${tag}`, big.length === 0 && off.length === 0, `圖高 ${g.sec.map(s => s.pich).join('/')}（基準 ${ref}）、圖左緣不在格線上 ${off.length}`);
  }
  if (g.frame === 'mid' && g.n >= 2) {
    const fulls = g.sec.filter(s => s.full), rest = g.sec.filter(s => !s.full);
    if (fulls.length && rest.length) R(`C7@${tag}`, Math.max(...fulls.map(s => s.h)) <= Math.max(...rest.map(s => s.h)), `跨滿那則高 ${fulls.map(s => s.h)}／其他 ${rest.map(s => s.h)}`);
    else if (fulls.length) R(`C7@${tag}`, fulls[0].h <= g.lm.h + 40, `跨滿那則高 ${fulls[0].h}（頭條圖 ${g.lm.h}）`);
  }
  if (g.frame === 'mid' && g.n === 1) R(`C8@${tag}`, g.cols === '326px 300px', `cols ${g.cols}（原站 W=650 N=1：326px 300px）`);
}
// 高度隨「列數」長、不隨「則數」長：寬層 4 → 7 則（次要新聞 3 → 6）只多一列 ⇒ H7 − H4 ≤ 那一列最高一則＋row-gap（從頁上量，不寫死數字 —— G-226）
const w4 = geo.find(g => g.frame === 'wide' && g.n === 4), w7 = geo.find(g => g.frame === 'wide' && g.n === 7);
const rowH = w7 ? Math.max(...w7.sec.slice(1, 4).map(s => s.h)) + 16 : 0;  // 4 → 7 多出來的是第 3～5 則那一列（7 則的最後兩則與 4 則的最後兩則同為各佔一半）
R('C6@wide/4→7', w4 && w7 && w7.H - w4.H <= rowH + 1, `H4 ${w4?.H} → H7 ${w7?.H}，差 ${w7 && w4 ? w7.H - w4.H : '?'}（一列＋gap ${rowH}；原站 W=1200 4 則 1173 → 7 則 2219）`);
const seen = new Set(geo.map(g => `${g.frame}/${g.n}`));
R('C0 樣本齊全', ['wide/1', 'wide/2', 'wide/3', 'wide/4', 'wide/5', 'wide/6', 'wide/7', 'mid/1', 'mid/2', 'mid/3', 'mid/4', 'narrow/1', 'narrow/3'].every(k => seen.has(k)), [...seen].join(' '));

const pics = await ev(`[...document.querySelectorAll('.tc-pic')].map(p => { const r = p.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })`);
const badPic = pics.filter(([w, h]) => Math.abs(h - w * 9 / 16) > 1);
R('C9 每張圖都是 16:9', pics.length > 0 && badPic.length === 0, `${pics.length} 張、比例不對 ${badPic.length}${badPic.length ? ' ' + JSON.stringify(badPic.slice(0, 4)) : ''}`);
const st = await ev(STAT);
const files = Object.keys(st.byFile);
R('S1 結構偽類只在 count.css', files.length === 1 && files[0].endsWith('count.css') && !st.inlineStruct, JSON.stringify(st.byFile) + ` inline=${st.inlineStruct}`);
R('S2 帶結構偽類的規則只寫自訂屬性', st.nonCustom.length === 0, JSON.stringify(st.nonCustom).slice(0, 300));
R('S3a 條件規則裡沒有結構偽類', st.inCond.length === 0, JSON.stringify(st.inCond).slice(0, 300));
const cc = st.conds.filter(c => c.file.endsWith('count.css'));
R('S3b count.css 只有兩條 @container、門檻 30rem／43.75rem', cc.length === 2 && /30rem/.test(cc[0].c) && /43\.75rem/.test(cc[1].c) && cc.every(c => c.c.startsWith('@container tc')), JSON.stringify(cc));

const req = createRequire(import.meta.url);
const jsPath = path.join(BUNDLE, 'components/components.bundle.js');
delete req.cache[jsPath];
const T = req(jsPath); const src = readFileSync(jsPath, 'utf8');
const thrown = T.FORBIDDEN.filter(k => { try { T.Standard({ [k]: 3 }); return false; } catch { return true; } });
const html = T.Standard({ stories: [{ title: 'a' }, { title: 'b' }, { title: 'c' }] });
const cls = [...html.matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(/\s+/));
const badCls = cls.filter(c => /\d|lead|single|grid|count|first|last/.test(c));
R('S4 JS 不數、不選版型', thrown.length === T.FORBIDDEN.length && T.FORBIDDEN.includes('count') && !/\.length/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/SCENES\.length/g, '')) && badCls.length === 0, `throw ${thrown.length}/${T.FORBIDDEN.length}、.length（註解與 SCENES 以外）${/\.length/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/SCENES\.length/g, ''))}、壞 class ${badCls.join(',') || '無'}`);

const lum = hex => { const v = hex.replace('#', '').match(/../g).map(x => parseInt(x, 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const bg = st.colors['--tc-bg'];
const crs = ['--tc-muted', '--tc-accent', '--tc-text', '--tc-ink'].map(k => [k, cr(st.colors[k], bg).toFixed(2)]);
R('S5 對比 ≥ 4.5', crs.every(([, v]) => v >= 4.5), crs.map(([k, v]) => `${k} ${v}`).join('、'));
R('S6 reduced-motion', st.rm, '');

const bad = results.filter(r => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length}${bad.length ? '　紅：' + bad.map(r => r.id).join(' ') : ''}`);
console.log('REDS=' + bad.map(r => r.id).join('|'));
kill(); process.exit(bad.length ? 1 : 0);
