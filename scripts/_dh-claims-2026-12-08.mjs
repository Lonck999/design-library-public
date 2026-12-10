#!/usr/bin/env node
/* _dh-claims-2026-12-08.mjs — dash-hang（marker-glyphed 1/2）主張
 * 用法：node scripts/_dh-claims-2026-12-08.mjs [bundle 根目錄，預設 bundles/dash-hang]
 * 輸出：每條 ✓／✗ ＋ 最後一行 `CLAIMS n/m REDS=…`（負向控制讀這行）
 *
 * 🔴 G-231：集合不從受測的 CSS 列 —— 「正文清單項」＝夾具裡 #ul-main／#ol-main 的 li（HTML），數量跟設計常數比。
 * 🔴 G-234①：數字門檻都寫出處（夾具數／原站值／WCAG／像素量測解析度）。
 * 🔴 G-235：PNG 解碼讀 IHDR color type；像素主張一律先跑正向對照（控制字串的墨水一定要找得到），印出來。
 * 🔴 KNOWN-ISSUES 11-15／G-234②／G-235③：本支不用 clip —— 先 scrollIntoView，截「整個視窗」，
 *    直接用 getBoundingClientRect 的視窗座標取像素（沒有文件座標換算這一步）。
 * 🔴 G-230⑤：溢出跟 390 比，不跟 innerWidth 比。
 * 🔴 KNOWN-ISSUES 12-07 WATCH：forced-colors 下顏色量像素；先載入過一次頁面再設 forced-colors。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateSync } from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/dash-hang'));
const URL_ = pathToFileURL(path.join(BUNDLE, 'examples/ui-kit.html')).href;
const N_UL = 5, N_OL = 11;               // 夾具設計：#ul-main 5 項、#ol-main 11 項（要有兩位數）
const N_PLAIN_LISTS = 3, N_PLAIN_LI = 8; // 夾具設计：頁首導覽 3 項＋兩張卡片 3＋2 項
const N_NOTES = 2;                       // 夾具設計：2 則註腳
const MARKER_UL = '"– "';                // 原站 ia.net `ul{list-style:"– "}`（逐字）
const PX_TOL = 0;                        // 像素主張容差：0。出處：第一輪 9 個量測（H1／H3／F1 × 寬 × 主題）實量差全是 0 —— 記號與對照是同字型、同一個次像素起點，逐點相同；
                                         // 第一版寫 1px，負向控制 orig-margin（原站的 1.1em，在本份字型差 0.05em＝0.94～1.1px）因此全綠（G-236）

const results = []; let crashed = false;
const claim = (id, ok, msg) => { results.push({ id, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${id}  ${msg}`); };
const finish = () => {
  const reds = results.filter(r => !r.ok).map(r => r.id);
  console.log(`\nCLAIMS ${results.length - reds.length}/${results.length} REDS=${reds.join(',') || '-'}${crashed ? ',CRASH' : ''}`);
};
process.on('uncaughtException', e => { crashed = true; console.log('CRASH', e.stack || e); finish(); process.exit(2); });

/* ── 原始碼主張 ─────────────────────────────────────────────── */
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(BUNDLE).filter(f => /\.(css|js|html)$/.test(f));
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
const rel = f => path.relative(BUNDLE, f);
const lsFiles = files.filter(f => /list-style|::marker/.test(strip(readFileSync(f, 'utf8')))).map(rel);
claim('A1', lsFiles.length === 1 && lsFiles[0] === 'tokens/marker.css', `宣告 list-style／::marker 的檔：${lsFiles.join(', ') || '無'}（應只有 tokens/marker.css）`);
const comp = strip(readFileSync(path.join(BUNDLE, 'components/site.css'), 'utf8'));
// 選到清單（ul／ol／[data-list]／掛在 ul 上的 .dh-head__nav）的規則裡，拿掉 block 方向的邊距後，還有沒有 margin／padding（含簡寫、inline、left）
const listRules = [...comp.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
  .filter(m => /\b(ul|ol)\b|data-list|dh-head__nav/.test(m[1].split(/\s+/).pop() || m[1]))
  .filter(m => /(^|[;\s])(margin|padding)(-inline-start|-inline|-left)?\s*:/.test(m[2].replace(/(margin|padding)-block(-start|-end)?\s*:[^;]*;?/g, '')));
const compHang = (comp.match(/--dh-hang|--dh-marker-|--dh-note-hang/g) || []).length;
claim('A2', listRules.length === 0 && compHang === 0, `components/site.css 對清單寫行內方向邊距 ${listRules.length}（${listRules.map(m => m[1].trim()).join(' ｜ ')}）、讀記號 token ${compHang} 處（皆應 0）`);
const js = strip(readFileSync(path.join(BUNDLE, 'components/components.bundle.js'), 'utf8'));
const jsTouch = (js.match(/listStyle|list-style|marker|--dh-hang|marginLeft|marginInline/g) || []).length;
claim('A3', jsTouch === 0, `JS 碰記號／清單邊距 ${jsTouch} 處（應 0）`);
const html = readFileSync(path.join(BUNDLE, 'examples/ui-kit.html'), 'utf8');
const inline = (strip(html).match(/style\s*=/g) || []).length;
claim('A4', inline === 0, `HTML inline style ${inline} 處（應 0）`);

/* ── PNG（G-235：讀 IHDR color type）─────────────────────────── */
const png = buf => { let o = 8, w, h, ct, idat = []; while (o < buf.length) { const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8); if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ct = buf[o + 17]; } if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)); const bpp = ct === 6 ? 4 : ct === 2 ? 3 : NaN, stride = w * bpp;
  if (!bpp) throw new Error('PNG color type ' + ct + ' 不支援'); const out = Buffer.alloc(h * stride); let p = 0;
  for (let y = 0; y < h; y++) { const ft = raw[p++]; for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0; let v = raw[p++];
    if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1; else if (ft === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[y * stride + x] = v & 255; } }
  return { w, h, ct, px: (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]] }; };

/* ── 瀏覽器 ─────────────────────────────────────────────────── */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 120);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-dhc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
const load = async () => { await send('Page.navigate', { url: URL_ }); await sleep(700); await ev('document.fonts.ready.then(() => true)'); await sleep(150); };
const shot = async () => png(Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
const setView = async (w, h, scheme, forced = false) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, { name: 'forced-colors', value: forced ? 'active' : 'none' }] });
  await load();
};
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('Accessibility.enable');
await setView(1280, 900, 'light');

const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const alpha = s => { const m = s.match(/[\d.]+/g) || []; return m.length >= 4 ? Number(m[3]) : 1; };
const over = (fg, bg) => { const a = alpha(fg), f = rgb(fg); return f.map((v, i) => v * a + bg[i] * (1 - a)); };   // 半透明前景疊在底上（muted 是 66% alpha）
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const inked = (p, bg) => Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 60;   // 60＝反鋸齒邊緣以上（字墨與底差 > 500）

/* 一列的墨水範圍：在 [x0, x1) × 該行第一行字的上下界 內，最左與最右的墨水 x */
const inkSpan = (img, bg, x0, x1, y0, y1) => { let L = null, R = null;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(img.h, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(img.w, Math.ceil(x1)); x++)
    if (inked(img.px(x, y), bg)) { if (L === null || x < L) L = x; if (R === null || x > R) R = x; }
  return { L, R }; };

/* 某個 li 的記號墨水（真的）vs 控制字串放在段落左緣的墨水（正向對照）*/
const GEOM = sel => String.raw`(() => { const li = document.querySelector(${JSON.stringify(sel)}); li.scrollIntoView({ block: 'center' });
  const r = document.createRange(); r.selectNodeContents(li); const first = [...r.getClientRects()][0];
  const col = li.closest('.dh-col'), p = li.parentElement.previousElementSibling;
  const pr = p.getBoundingClientRect();
  return { textL: first.left, top: first.top, bottom: first.bottom, pL: pr.left, colL: col.getBoundingClientRect().left, fs: parseFloat(getComputedStyle(li).fontSize),
    bg: getComputedStyle(document.body).backgroundColor }; })()`;
const CONTROL = (sel, text, mode) => String.raw`(() => { const li = document.querySelector(${JSON.stringify(sel)});
  const old = document.getElementById('_ctl'); if (old) old.remove();
  if (${JSON.stringify(mode)} === 'off') { li.style.visibility = ''; return true; }
  const r = document.createRange(); r.selectNodeContents(li); const first = [...r.getClientRects()][0];
  const p = li.parentElement.previousElementSibling.getBoundingClientRect();
  const s = document.createElement('span'); s.id = '_ctl'; s.textContent = ${JSON.stringify(text)};
  const cs = getComputedStyle(li);
  s.style.cssText = 'position:fixed;white-space:pre;margin:0;padding:0;line-height:' + cs.lineHeight + ';font:' + cs.font + ';color:' + cs.color + ';left:' + p.left + 'px;top:' + (first.top) + 'px';
  li.style.visibility = 'hidden'; document.body.appendChild(s); return true; })()`;
const markerVsControl = async (sel, text) => {
  const g = await ev(GEOM(sel)); await sleep(80);
  const bg = rgb(g.bg);
  const real = inkSpan(await shot(), bg, g.colL - 3 * g.fs, g.textL - 0.5, g.top, g.bottom);
  await ev(CONTROL(sel, text, 'on')); await sleep(80);
  const ctl = inkSpan(await shot(), bg, g.colL - 3 * g.fs, g.textL - 0.5, g.top, g.bottom);
  await ev(CONTROL(sel, text, 'off'));
  return { g, real, ctl };
};

const LISTS = String.raw`(() => {
  const pick = s => [...document.querySelectorAll(s)];
  const one = li => { const c = getComputedStyle(li), m = getComputedStyle(li, '::marker'); return { lst: c.listStyleType, pos: c.listStylePosition, color: c.color, mcolor: m.color, mweight: m.fontWeight, w: c.fontWeight }; };
  return {
    ul: pick('#ul-main > li').map(one), ol: pick('#ol-main > li').map(one),
    plainLists: pick('[data-list="plain"]').map(u => ({ role: u.getAttribute('role'), lst: getComputedStyle(u).listStyleType, n: u.children.length, liLst: [...u.children].map(li => getComputedStyle(li).listStyleType) })),
    notes: pick('.dh-notes ol > li').map(li => { const b = getComputedStyle(li, '::before'); return { content: b.content, float: b.float || b.cssFloat, w: parseFloat(b.width), fs: parseFloat(b.fontSize), fw: b.fontWeight, ml: parseFloat(b.marginInlineStart || b.marginLeft), lst: getComputedStyle(li).listStyleType }; }),
    body: { bg: getComputedStyle(document.body).backgroundColor, color: getComputedStyle(document.body).color },
    muted: getComputedStyle(document.querySelector('.dh-lede')).color,
    btns: pick('.dh-btn').map(b => ({ bg: getComputedStyle(b).backgroundColor, color: getComputedStyle(b).color })),
    sw: document.documentElement.scrollWidth,
  }; })()`;

for (const [W, H] of [[1280, 900], [390, 844]]) {
  for (const scheme of ['light', 'dark']) {
    if (!(W === 1280 && scheme === 'light')) await setView(W, H, scheme);
    const tag = `${W}/${scheme}`;
    const S = await ev(LISTS);

    // S1：正文清單項的記號字串（集合＝夾具 #ul-main 的 li）
    claim(`S1-${tag}`, S.ul.length === N_UL && S.ul.every(x => x.lst === MARKER_UL && x.pos === 'outside') && S.ol.length === N_OL && S.ol.every(x => x.lst === 'decimal'),
      `ul ${S.ul.length}/${N_UL} 項記號 ${[...new Set(S.ul.map(x => x.lst))].join('/')}（應 ${MARKER_UL} outside）；ol ${S.ol.length}/${N_OL} 項 ${[...new Set(S.ol.map(x => x.lst))].join('/')}（應 decimal）`);
    // S2：記號色＝字色、記號字重＝字重（原站兩種主題都相同）
    const s2bad = [...S.ul, ...S.ol].filter(x => x.mcolor !== x.color || x.mweight !== x.w);
    claim(`S2-${tag}`, S.ul.length + S.ol.length === N_UL + N_OL && s2bad.length === 0, `記號色／字重 ≠ 字的 ${s2bad.length} 項（原站 computed：記號色＝字色）`);
    // S3：plain 清單不畫記號、仍有 role=list
    const pl = S.plainLists;
    claim(`S3-${tag}`, pl.length === N_PLAIN_LISTS && pl.reduce((a, u) => a + u.n, 0) === N_PLAIN_LI && pl.every(u => u.role === 'list' && u.liLst.every(v => v === '""')),
      `plain 清單 ${pl.length}/${N_PLAIN_LISTS}、項 ${pl.reduce((a, u) => a + u.n, 0)}/${N_PLAIN_LI}；role ${pl.map(u => u.role).join('/')}；記號 ${[...new Set(pl.flatMap(u => u.liLst))].join('/')}（應 "" ）`);
    // S4：註腳數字＝counter，浮在左邊、寬＝1.25em（原站 width 1.25em／margin-left -1.25em）
    const nt = S.notes;
    claim(`S4-${tag}`, nt.length === N_NOTES && nt.every(n => /counter\(dh-note\)/.test(n.content) && (n.float === 'left' || n.float === 'inline-start') && Math.abs(n.w - 1.25 * n.fs) < 0.5 && Math.abs(n.ml + 1.25 * n.fs) < 0.5 && n.fw === '700' && n.lst === '""'),
      `註腳 ${nt.length}/${N_NOTES}：${nt.map(n => `${n.content} ${n.float} w=${n.w.toFixed(2)} ml=${n.ml.toFixed(2)} fs=${n.fs.toFixed(2)} fw=${n.fw}`).join(' ｜ ')}`);
    // C1：對比（WCAG：正文 ≥ 7 AAA 是原站兩套都達到的值；muted／按鈕 ≥ 4.5 AA）
    const bg = rgb(S.body.bg);
    const cInk = ratio(rgb(S.body.color), bg), cMuted = ratio(over(S.muted, bg), bg), cBtn = S.btns.map(b => ratio(rgb(b.color), rgb(b.bg)));
    claim(`C1-${tag}`, cInk >= 7 && cMuted >= 4.5 && cBtn.length === 2 && cBtn.every(c => c >= 4.5), `正文 ${cInk.toFixed(2)}、muted ${cMuted.toFixed(2)}（${S.muted} 疊在底上）、按鈕 ${cBtn.map(c => c.toFixed(2)).join('/')}`);
    // R1：溢出（G-230⑤：跟 390 比）
    if (W === 390) claim(`R1-${tag}`, S.sw <= 390, `scrollWidth ${S.sw}（應 ≤ 390）`);

    // H1：ul 記號左緣＝段落左緣（像素；正向對照＝同字型的 "– " 放在段落左緣）
    const u1 = await markerVsControl('#ul-main > li:nth-child(1)', '– ');
    claim(`H1-${tag}`, u1.ctl.L !== null && u1.real.L !== null && Math.abs(u1.real.L - u1.ctl.L) <= PX_TOL,
      `ul 記號墨水左緣 ${u1.real.L}、對照（"– " 放在段落左緣 ${u1.g.pL.toFixed(1)}）${u1.ctl.L} —— 差 ${u1.real.L === null || u1.ctl.L === null ? '量不到' : u1.real.L - u1.ctl.L}px（容差 ${PX_TOL}）`);
    // H2：換行的第二行對齊第一行的字（不是對齊記號）
    const wrap = await ev(String.raw`(() => { const li = document.querySelector('#ul-main > li:nth-child(3)'); const r = document.createRange(); r.selectNodeContents(li); const rs = [...r.getClientRects()]; const lines = [...new Map(rs.map(x => [Math.round(x.top), x.left])).values()]; return { n: lines.length, lefts: lines }; })()`);
    claim(`H2-${tag}`, wrap.n >= 2 && wrap.lefts.every(x => Math.abs(x - wrap.lefts[0]) < 0.5), `第 3 項 ${wrap.n} 行，每行左緣 ${wrap.lefts.map(x => x.toFixed(1)).join('/')}（夾具故意寫長，應 ≥2 行且同一左緣）`);
    // H3：ol 一位數記號左緣＝段落左緣（正向對照 "1. "）
    const o1 = await markerVsControl('#ol-main > li:nth-child(1)', '1. ');
    claim(`H3-${tag}`, o1.ctl.L !== null && o1.real.L !== null && Math.abs(o1.real.L - o1.ctl.L) <= PX_TOL,
      `ol「1.」墨水左緣 ${o1.real.L}、對照 ${o1.ctl.L} —— 差 ${o1.real.L === null || o1.ctl.L === null ? '量不到' : o1.real.L - o1.ctl.L}px`);
    // H4：ol 數字靠右對齊：「1.」與「10.」的墨水右緣同一個 x；「10.」左緣不出畫面
    const o10 = await markerVsControl('#ol-main > li:nth-child(10)', '10. ');
    claim(`H4-${tag}`, o1.real.R !== null && o10.real.R !== null && Math.abs(o1.real.R - o10.real.R) <= PX_TOL && o10.real.L > 0,
      `「1.」右緣 ${o1.real.R}、「10.」右緣 ${o10.real.R}；「10.」左緣 ${o10.real.L}（應 > 0）`);
    if (W === 1280 && scheme === 'light') {
      // P0：解碼器正向對照（G-235 動作 1）：視窗左上角是頁首玻璃底，與 body 底差 ≤ 12（rgb(249 249 249 / .8) 疊 #F9F9F9 ＝ 同色）
      const img = await shot(); const p0 = img.px(2, 2);
      claim('P0', img.ct === 2 || img.ct === 6 ? Math.abs(p0[0] - bg[0]) <= 12 && Math.abs(p0[1] - bg[1]) <= 12 : false, `PNG color type ${img.ct}、(2,2)=${p0.join(',')}、body ${bg.join(',')}`);
    }
  }
}

/* E：無障礙（Chrome AX：plain 清單仍是 list；⚠ Safari 不量）*/
await setView(1280, 900, 'light');
const roles = [];
const doc = await send('DOM.getDocument', { depth: -1 });
const q = await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: 'ul, ol' });
for (const n of q.result.nodeIds) { const ax = await send('Accessibility.getPartialAXTree', { nodeId: n, fetchRelatives: false }); roles.push(ax.result?.nodes?.[0]?.role?.value); }
claim('E1', roles.length === 1 + 1 + N_PLAIN_LISTS + 1 && roles.every(r => r === 'list'), `ul／ol ${roles.length} 個（應 6：正文 2＋plain 3＋註腳 1）AX role：${roles.join('/')}`);

/* G：參考線開關 */
const g1 = await ev(String.raw`(() => { const b = document.querySelector('[data-guide-toggle]'); b.click(); const col = document.querySelector('.dh-col'); const a = getComputedStyle(col, '::before');
  return { guide: document.body.dataset.guide, pressed: b.getAttribute('aria-pressed'), content: a.content, w: a.width, left: a.left }; })()`);
claim('G1', g1.guide === 'on' && g1.pressed === 'true' && g1.content === '""' && g1.w === '1px' && g1.left === '0px', `按一下：data-guide=${g1.guide}、aria-pressed=${g1.pressed}、參考線 ${g1.content} ${g1.w} left ${g1.left}`);

/* F：forced-colors（已載入過頁面 ⇒ 再設模擬再載入）：記號仍畫得出來（像素）*/
await setView(1280, 900, 'light', true);
const fcOk = await ev('matchMedia("(forced-colors: active)").matches');
const f1 = await markerVsControl('#ul-main > li:nth-child(1)', '– ');
const fBtn = await ev('getComputedStyle(document.querySelector(".dh-btn")).borderTopStyle + " " + getComputedStyle(document.querySelector(".dh-btn")).borderTopWidth');
claim('F1', fcOk && f1.real.L !== null && f1.ctl.L !== null && Math.abs(f1.real.L - f1.ctl.L) <= PX_TOL && fBtn === 'solid 1px', `forced=${fcOk}；記號墨水左緣 ${f1.real.L}／對照 ${f1.ctl.L}；按鈕框 ${fBtn}`);

finish();
kill(); process.exit(0);
