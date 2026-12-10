#!/usr/bin/env node
/* _al-claims-2026-12-07.mjs — amend-line（strike-voided 2/2）主張
 * 用法：node scripts/_al-claims-2026-12-07.mjs [bundle 根目錄，預設 bundles/amend-line]
 * 輸出：每條 ✓／✗ ＋ 最後一行 `CLAIMS n/m REDS=…`（負向控制讀這行）
 *
 * 🔴 G-231：「每一個記號」的集合不從受測的 CSS 列：記號＝DOM 裡所有 del／ins 元素（HTML 語意），
 *   數量另跟夾具設計常數比（N_DEL 8、N_INS 9：ui-kit.html 註解 ①～④＋§1 note＋§6 表）。
 *   每個記號的「預期狀態」＝最近的 [data-amend-status] 祖先（夾具資料），各狀態數量也跟設計常數比（DEFAULT 6／CANDIDATE 7／PROPOSED 4）。
 *   預期線樣式、預期色從原站 base.css 常數（STYLE、INK），不讀 amend.css。
 * 🔴 G-234①：數字門檻都寫出處（夾具數／原站值／WCAG）。
 * 🔴 G-230⑤：溢出跟 390 比，不跟 innerWidth 比。KNOWN-ISSUES 11-15：clip 用文件座標（加 scrollY）。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/amend-line'));
const URL_ = pathToFileURL(path.join(BUNDLE, 'examples/ui-kit.html')).href;
const N_DEL = 8, N_INS = 9;                                             // 夾具設計
const N_STATUS = { default: 6, candidate: 7, proposed: 4 };             // 夾具設計（§1 note 2＋§5 2＋表第 1 列 2／§2 4＋§3 1＋表 2／§4 2＋表 2）
const N_REGIONS_WITH_VIEWS = 3;                                         // §2 §3 §4
const INK = { del: [170, 0, 0], ins: [0, 97, 0] };                      // 原站 base.css --del-text #AA0000、--ins-text #006100
const STYLE = { default: { del: 'solid', ins: 'dashed' }, candidate: { del: 'dotted', ins: 'dotted' }, proposed: { del: 'double', ins: 'double' } };   // 原站 base.css 的四條（含 .correction／.proposed）
const WORD = { default: '', candidate: 'candidate ', proposed: 'proposed ' };
const LINE = { del: 'line-through', ins: 'underline' };
const KIND = { del: 'deletion', ins: 'insertion' };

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
const ltFiles = files.filter(f => /line-through/.test(strip(readFileSync(f, 'utf8')))).map(rel);
claim('A1', ltFiles.length === 1 && ltFiles[0] === 'tokens/amend.css', `宣告 line-through 的檔：${ltFiles.join(', ') || '無'}（應只有 tokens/amend.css）`);
const comp = strip(readFileSync(path.join(BUNDLE, 'components/spec.css'), 'utf8'));
const compSel = comp.split('{').map(x => x.split('}').pop()).filter(x => /\b(del|ins)\b/.test(x));
const compTok = (comp.match(/--al-(del|ins)-/g) || []).length;
claim('A2', compSel.length === 0 && compTok === 0, `components/spec.css 選到 del／ins 的選擇器 ${compSel.length}（${compSel.map(s => s.trim()).join(' ｜ ')}）、讀 --al-del-／--al-ins- ${compTok} 處（皆應 0）`);
const js = strip(readFileSync(path.join(BUNDLE, 'components/components.bundle.js'), 'utf8'));
const jsBad = [/['"][^'"]*\b(del|ins)\b[^'"]*['"]/, /\.hidden\b/, /\.style\b/, /classList/].filter(r => r.test(js)).map(String);
claim('A3', jsBad.length === 0, `JS 不碰記號（不選 del／ins、不設 hidden／style／classList）：命中 ${jsBad.join(' ') || '無'}`);
const html = readFileSync(path.join(BUNDLE, 'examples/ui-kit.html'), 'utf8');
const inlineMark = (strip(html).match(/style="[^"]*text-decoration/g) || []).length;
claim('A4', inlineMark === 0, `HTML inline text-decoration ${inlineMark} 處`);

/* ── 瀏覽器 ─────────────────────────────────────────────────── */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 120);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-alc-'));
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
const load = async () => { await send('Page.navigate', { url: URL_ }); await sleep(900); };
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('Accessibility.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await load();

const MARKS = String.raw`(() => [...document.querySelectorAll('del, ins')].map((e, i) => {
  const c = getComputedStyle(e), b = getComputedStyle(e, '::before'), a = getComputedStyle(e, '::after');
  const st = e.closest('[data-amend-status]'); const reg = e.closest('.al-amend');
  let bg = null; for (let n = e; n; n = n.parentElement) { const v = getComputedStyle(n).backgroundColor; if (v && !/rgba\(0, 0, 0, 0\)|transparent/.test(v)) { bg = v; break; } }
  return { i, kind: e.tagName.toLowerCase(), status: st ? st.getAttribute('data-amend-status') : 'default', region: reg && reg.id, regionView: reg && reg.getAttribute('data-amend-view'),
    display: c.display, line: c.textDecorationLine, style: c.textDecorationStyle, color: c.color, dcol: c.textDecorationColor, thick: c.textDecorationThickness, fs: parseFloat(c.fontSize),
    before: b.content, after: a.content, bPos: b.position, bClip: b.clipPath, bW: b.width, bg, t: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30),
    links: [...e.querySelectorAll('a[href]')].map(l => { const k = getComputedStyle(l); return { color: k.color, line: k.textDecorationLine, bb: k.borderBottomWidth + ' ' + k.borderBottomStyle }; }) };
}))()`;
const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const same = (a, b) => a.length === 3 && a.every((v, i) => Math.abs(v - b[i]) <= 1);
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

const M = await ev(MARKS);
const nDel = M.filter(m => m.kind === 'del').length, nIns = M.filter(m => m.kind === 'ins').length;
const byStatus = Object.fromEntries(Object.keys(N_STATUS).map(k => [k, M.filter(m => m.status === k).length]));
claim('B1', nDel === N_DEL && nIns === N_INS && Object.keys(N_STATUS).every(k => byStatus[k] === N_STATUS[k]),
  `記號 del ${nDel}/${N_DEL}、ins ${nIns}/${N_INS}；狀態 ${JSON.stringify(byStatus)}（設計 ${JSON.stringify(N_STATUS)}）`);
const b2bad = M.filter(m => m.line !== LINE[m.kind] || !same(rgb(m.color), INK[m.kind]) || m.dcol !== m.color);
claim('B2', M.length === N_DEL + N_INS && b2bad.length === 0, `每個記號：del 穿過／ins 底下、色＝原站 #AA0000／#006100、線色＝字色 —— 不符 ${b2bad.length}：${b2bad.slice(0, 4).map(m => `${m.kind}#${m.i} ${m.line} ${m.color} ${m.dcol}`).join(' ｜ ')}`);
const b3bad = M.filter(m => m.style !== STYLE[m.status][m.kind]);
claim('B3', M.length === N_DEL + N_INS && b3bad.length === 0, `線樣式＝最近 [data-amend-status] 祖先的狀態（編輯 solid／dashed、candidate dotted、proposed double）—— 不符 ${b3bad.length}：${b3bad.slice(0, 5).map(m => `${m.kind}#${m.i}@${m.status}=${m.style}`).join(' ｜ ')}`);
const b4bad = M.filter(m => Math.abs(parseFloat(m.thick) - Math.max(1, m.fs * .0625)) > .05);
claim('B4', M.length && b4bad.length === 0, `線寬＝max(1px, .0625em)：不符 ${b4bad.length}（${[...new Set(M.map(m => m.fs + 'px→' + m.thick))].join(' ')}）`);
const sayText = s => (s.match(/"([^"]*)"/g) || []).map(x => x.slice(1, -1)).join('');
const b5bad = M.filter(m => sayText(m.before).trim() !== `[${WORD[m.status]}${KIND[m.kind]} start]` || sayText(m.after).trim() !== `[${WORD[m.status]}${KIND[m.kind]} end]`);
claim('B5', M.length && b5bad.length === 0, `::before／::after 的字＝[狀態 kind start／end]（狀態從祖先）—— 不符 ${b5bad.length}：${b5bad.slice(0, 3).map(m => `${m.kind}#${m.i}@${m.status} ${sayText(m.before)}`).join(' ｜ ')}`);
const b6bad = M.filter(m => m.bPos !== 'absolute' || m.bW !== '1px' || !/inset\(50%\)/.test(m.bClip));
claim('B6', M.length && b6bad.length === 0, `隱藏文字看不見（absolute、1px、clip-path inset(50%)）：不符 ${b6bad.length}`);
const contr = M.map(m => ({ m, r: ratio(rgb(m.color), rgb(m.bg || 'rgb(255,255,255)')) }));
const minC = Math.min(...contr.map(x => x.r));
claim('B7', M.length && minC >= 4.5, `記號字對實際底色最低 ${minC.toFixed(2)}（WCAG 4.5）—— 底色 ${[...new Set(M.map(m => m.bg))].join(' ')}`);
const lk = M.flatMap(m => m.links.map(l => ({ m, l })));
const b8bad = lk.filter(({ m, l }) => l.color !== m.color || l.line !== 'none' || !/^1px solid/.test(l.bb));
claim('B8', lk.length === 2 && b8bad.length === 0, `記號裡的連結 ${lk.length}/2（夾具：§2 ins 的 RangeError、§3 ins 的 this —— 第一版寫 1 是沒數夾具，G-234① 第六次）：色跟記號、底線讓給記號、改 1px 框線 —— 不符 ${b8bad.length}`);

/* ── 無障礙樹：隱藏文字真的念得到 ──────────────────────────── */
const ax = (await send('Accessibility.getFullAXTree')).result.nodes;
const byId = new Map(ax.map(n => [n.nodeId, n]));
const byBackend = new Map(ax.filter(n => n.backendDOMNodeId).map(n => [n.backendDOMNodeId, n]));
const text = n => { if (!n) return ''; const t = n.role?.value === 'StaticText' ? (n.name?.value || '') : ''; return t + (n.childIds || []).map(c => text(byId.get(c))).join(''); };
const doc = (await send('DOM.getDocument', { depth: -1 })).result.root;
const q = (await send('DOM.querySelectorAll', { nodeId: doc.nodeId, selector: 'del, ins' })).result.nodeIds;
const axOut = [];
for (const [i, nid] of q.entries()) { const d = (await send('DOM.describeNode', { nodeId: nid })).result.node; const n = byBackend.get(d.backendNodeId); axOut.push({ i, role: n?.role?.value, txt: text(n).replace(/\s+/g, ' ').trim() }); }
const c1bad = axOut.filter((a, i) => { const m = M[i]; return !(a.role === KIND[m.kind]) || !a.txt.includes(`[${WORD[m.status]}${KIND[m.kind]} start]`) || !a.txt.includes(`[${WORD[m.status]}${KIND[m.kind]} end]`); });
console.log('   C1 例：' + axOut.slice(0, 2).map(a => `${a.role}「${a.txt.slice(0, 90)}」`).join(' ｜ '));
claim('C1', axOut.length === N_DEL + N_INS && c1bad.length === 0, `無障礙樹：每個記號 role＝deletion／insertion 且子孫文字含「[狀態 kind start]…[… end]」—— 不符 ${c1bad.length}：${c1bad.slice(0, 3).map(a => `#${a.i} ${a.role} 「${a.txt.slice(0, 60)}」`).join(' ｜ ')}`);
const groups = ax.filter(n => n.role?.value === 'group' && n.backendDOMNodeId).map(n => n.name?.value || '');
const views = await ev(`[...document.querySelectorAll('.al-amend .al-views')].map(f => f.closest('.al-amend').querySelector('.al-amend__marker').textContent.trim())`);
const c2bad = views.filter(v => !groups.some(g => g.includes(v.replace(/:$/, ''))));
claim('C2', views.length === N_REGIONS_WITH_VIEWS && c2bad.length === 0, `檢視切換的群組名稱含修訂編號 ${views.length - c2bad.length}/${views.length}（群組名：${groups.filter(Boolean).join(' ｜ ')}）`);

/* ── 檢視切換：線只在比較時存在 ─────────────────────────────── */
await ev(`window.__mut = 0; window.__mo = new MutationObserver(r => { window.__mut += r.length; }); document.querySelectorAll('del, ins').forEach(e => window.__mo.observe(e, { attributes: true }));`);
/* 區塊沒有 id —— 按 section id 分組量 */
const D2 = [];
for (const reg of ['cc-3', 'ca-7', 'pc-2']) {
  for (const v of ['current', 'future', 'both']) {
    await ev(`document.querySelector('#${reg} input[value="${v}"]').click()`); await sleep(60);
    const r = await ev(String.raw`(() => { const sec = document.getElementById('${reg}');
      const ms = [...sec.querySelectorAll('del, ins')].map(e => { const c = getComputedStyle(e); return { kind: e.tagName.toLowerCase(), display: c.display, line: c.textDecorationLine, color: c.color, pcolor: getComputedStyle(e.parentElement).color, before: getComputedStyle(e, '::before').content, vis: e.checkVisibility(),
        links: [...e.querySelectorAll('a[href]')].map(l => [getComputedStyle(l).color, getComputedStyle(l).textDecorationLine, getComputedStyle(l).borderBottomWidth]) }; });
      const view = sec.querySelector('.al-amend').getAttribute('data-amend-view');
      const otherMarked = [...document.querySelectorAll('del, ins')].filter(e => !sec.contains(e)).every(e => getComputedStyle(e).textDecorationLine !== 'none' && e.checkVisibility());
      return { view, ms, otherMarked }; })()`);
    D2.push({ reg, v, ...r });
  }
}
const dBad = [];
for (const d of D2) {
  if (d.view !== (d.v === 'both' ? 'both' : d.v)) dBad.push(`${d.reg}/${d.v} data-amend-view=${d.view}`);
  if (!d.otherMarked) dBad.push(`${d.reg}/${d.v} 別區的記號被影響`);
  for (const m of d.ms) {
    const gone = (d.v === 'current' && m.kind === 'ins') || (d.v === 'future' && m.kind === 'del');
    const plain = (d.v === 'current' && m.kind === 'del') || (d.v === 'future' && m.kind === 'ins');
    if (gone && m.vis) dBad.push(`${d.reg}/${d.v} ${m.kind} 還看得到`);
    if (plain && (m.line !== 'none' || m.color !== m.pcolor || m.before !== 'none' || !m.vis)) dBad.push(`${d.reg}/${d.v} ${m.kind} 沒變回普通文字（${m.line} ${m.color} vs ${m.pcolor} ${m.before.slice(0, 30)}）`);
    if (plain && m.links.some(l => !same(rgb(l[0]), [3, 69, 117]) || l[1] !== 'underline' || l[2] !== '0px')) dBad.push(`${d.reg}/${d.v} 變回普通文字後連結沒變回連結 ${JSON.stringify(m.links)}`);
    if (d.v === 'both' && (m.line === 'none' || !m.vis)) dBad.push(`${d.reg}/both ${m.kind} 沒回來`);
  }
}
const nSwitched = D2.reduce((s, d) => s + d.ms.length, 0);
claim('D1', D2.length === 9 && nSwitched > 0 && dBad.length === 0, `三區 × 三檢視（${nSwitched} 次記號量測）：拿掉的一邊不見、留下的一邊變回普通文字（無線、色＝父層、不念 kind、連結變回 #034575 底線）、切回 both 全部回來、別區不受影響 —— 不符 ${dBad.length}：${dBad.slice(0, 4).join(' ｜ ')}`);
const mut = await ev('window.__mut');
claim('D2', mut === 0, `切換 9 次期間 del／ins 自己的屬性變動 ${mut} 次（JS 只寫區塊的 data-amend-view）`);

/* ── 狀態來自祖先：執行期改區塊的狀態，記號跟著變 ─────────────── */
const E = await ev(String.raw`(async () => { const a = document.querySelector('#cc-3 .al-amend'); a.setAttribute('data-amend-status', 'proposed'); await new Promise(r => setTimeout(r, 30));
  const ms = [...a.querySelectorAll('del, ins')].map(e => [getComputedStyle(e).textDecorationStyle, getComputedStyle(e, '::before').content]); a.setAttribute('data-amend-status', 'candidate'); return ms; })()`);
claim('E1', E.length === 4 && E.every(([s, c]) => s === 'double' && /proposed/.test(c)), `§2 區塊改成 proposed ⇒ 4/4 記號 double 且念 proposed：${E.map(x => x[0]).join(',')}`);
await ev(`document.documentElement.style.setProperty('--al-mark-line', '3px')`);
const th = await ev(`[...document.querySelectorAll('del, ins')].map(e => getComputedStyle(e).textDecorationThickness)`);
claim('E2', th.length === N_DEL + N_INS && th.every(t => t === '3px'), `根上改 --al-mark-line: 3px ⇒ ${th.filter(t => t === '3px').length}/${th.length} 跟著變`);
await ev(`document.documentElement.style.removeProperty('--al-mark-line')`);

/* ── 像素：線真的畫在該畫的位置 ────────────────────────────── */
const { inflateSync } = await import('node:zlib');
const png = buf => { let o = 8, w, h, ct, idat = []; while (o < buf.length) { const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8); if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ct = buf[o + 17]; } if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)); const bpp = ct === 6 ? 4 : ct === 2 ? 3 : NaN, stride = w * bpp;   // 🔴 Chrome captureScreenshot 的 PNG 是 RGB（color type 2），不是 RGBA —— _vm-claims 抄來的寫死 4（G-235）
  if (!bpp) throw new Error('PNG color type ' + ct + ' 不支援'); const out = Buffer.alloc(h * stride); let p = 0;
  for (let y = 0; y < h; y++) { const ft = raw[p++]; for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0; let v = raw[p++];
    if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1; else if (ft === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[y * stride + x] = v & 255; } }
  return { w, h, px: (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]] }; };
const shot = async clip => Buffer.from((await send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 } })).result.data, 'base64');
async function rowsOf(sel) {
  await ev(`document.querySelector('${sel}').scrollIntoView({ block: 'center' })`); await sleep(80);
  const box = await ev(`(() => { const r = document.querySelector('${sel}').getClientRects()[0]; return { x: Math.floor(r.x + scrollX), y: Math.floor(r.y + scrollY), width: Math.ceil(r.width), height: Math.ceil(r.height) }; })()`);
  const A = png(await shot(box));
  await ev(`(() => { const s = document.createElement('style'); s.id = '_noline'; s.textContent = 'del, ins { text-decoration-line: none !important }'; document.head.append(s); })()`); await sleep(60);
  const B = png(await shot(box)); await ev(`document.getElementById('_noline').remove()`);
  const rows = []; for (let y = 0; y < A.h; y++) { let n = 0; for (let x = 0; x < A.w; x++) { const p = A.px(x, y), q2 = B.px(x, y); if (Math.abs(p[0] - q2[0]) + Math.abs(p[1] - q2[1]) + Math.abs(p[2] - q2[2]) > 60) n++; } rows.push(n); }
  return { w: A.w, h: A.h, rows };
}
// 兩個都是 §5（編輯修訂：del solid、ins dashed）。門檻「該列 ≥25% 寬變色」的出處：
//   穿過字的線只在字與字的空隙、字身沒墨的地方改變像素（字本身已是同色）—— 修好 PNG 解碼後實測 del 兩列 50／136、65／136（37%、48%：
//   當時 del 裡有 <code>，等寬字的線位置不同 ⇒ 兩列；示範句改字後 93／113 一列），ins 虛線 311／419；反鋸齒雜訊列 ≤5 px。
//   🔴 第一版門檻 .5 是從 _vm-claims V16 抄的，而 V16 的 PNG 解碼把 RGB 當 RGBA（G-235）—— 抄來的門檻是在亂碼上「通過」的
const pd = await rowsOf('#changes del'), pi = await rowsOf('#changes ins');
const hit = (r, f) => r.rows.map((n, y) => n > r.w * f ? y : -1).filter(y => y >= 0);
const hd = hit(pd, .25), hi = hit(pi, .25);
console.log(`   P1 del 每列變色：${pd.rows.join(',')}\n   P1 ins 每列變色：${pi.rows.join(',')}`);
claim('P1', hd.length >= 1 && hd.every(y => y > pd.h * .3 && y < pd.h * .75) && hi.length >= 1 && hi.every(y => y >= pi.h * .6),
  `§5 del ${pd.w}×${pd.h} 變色列 ${hd.join(',') || '無'}（應在 30%～75%）；ins ${pi.w}×${pi.h} 變色列 ${hi.join(',') || '無'}（應在 ≥60%）`);

/* ── 390 不溢出 ────────────────────────────────────────────── */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await load();
const sw = await ev('document.documentElement.scrollWidth');
claim('R1', sw <= 390, `390 寬 scrollWidth ${sw}（跟 390 比）`);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

/* ── forced-colors：紅綠沒了，線的位置、樣式、念的字都還在 ───── */
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] });
await load(); await sleep(300);
const F = await ev(MARKS);
/* 🔴 不比 computed text-decoration-color：forced-colors 下它會回報作者色（#AA0000），畫出來的卻是強制色 ——
   負向控制 fc-no-color 第一輪用 computed 判、紅了；量像素才知道兩種寫法畫出來一樣（G-235，KNOWN-ISSUES 11-07 同族）。線色改由 P2 量像素 */
const fBad = F.filter(m => m.line !== LINE[m.kind] || m.style !== STYLE[m.status][m.kind] || !/start/.test(m.before));
claim('F1', F.length === N_DEL + N_INS && fBad.length === 0, `forced-colors：${F.length - fBad.length}/${F.length} 記號保留線位置與狀態樣式、隱藏文字仍在 —— 字色 ${[...new Set(F.map(m => m.color))].join(' ')}`);
const chroma = async sel => { await ev(`document.querySelector('${sel}').scrollIntoView({ block: 'center' })`); await sleep(80);
  const box = await ev(`(() => { const r = document.querySelector('${sel}').getClientRects()[0]; return { x: Math.floor(r.x + scrollX), y: Math.floor(r.y + scrollY), width: Math.ceil(r.width), height: Math.ceil(r.height) }; })()`);
  const A = png(await shot(box)); let n = 0; for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const p = A.px(x, y); if (Math.max(...p) - Math.min(...p) > 60) n++; } return n; };
const fcD = await rowsOf('#changes del'), fcI = await rowsOf('#changes ins');
const fhd = hit(fcD, .25), fhi = hit(fcI, .25);
const chD = await chroma('#changes del'), chI = await chroma('#changes ins');
claim('P2', chD === 0 && chI === 0 && fhd.length >= 1 && fhd.every(y => y > fcD.h * .3 && y < fcD.h * .75) && fhi.length >= 1 && fhi.every(y => y >= fcI.h * .6),
  `forced-colors 像素：§5 del／ins 彩色像素 ${chD}／${chI}（應 0：紅綠已被強制色取代）；線仍在 —— del 變色列 ${fhd.join(',') || '無'}、ins ${fhi.join(',') || '無'}`);

finish();
kill(); process.exit(0);
