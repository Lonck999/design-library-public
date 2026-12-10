#!/usr/bin/env node
/* _gg-claims-2026-12-02.mjs — gamut-lift 的主張（真瀏覽器＋讀原始碼）
 * 用法：node scripts/_gg-claims-2026-12-02.mjs [bundle 目錄，預設 bundles/gamut-lift]
 *   最後一行印 `REDS=<逗號分隔>`（全綠印 REDS=），負向控制讀這一行。
 * 頁面用 node:http 臨時伺服（file:// 下 cssRules 擲 SecurityError，G-98）。
 * 視窗：1280×900、390×844 × 主題 dark／light × 色域 srgb／p3（CDP Emulation.setEmulatedMedia color-gamut）＝ 8 種。
 *
 * G1  地板：srgb 模擬下，8 種裡 0 個元素的上色 computed 值含 display-p3／oklch（被量元素數 > 0）
 * G2  升級：srgb 下上色值「等於某個分級 token 的地板值」的屬性（數量由頁面量，> 0），在 p3 下全部改變（卡在地板的 = 0）
 * G3  元件不碰色：components/*.css ＋ tokens/roles.css 的顏色字面值數 ＝ roles.css 宣告的 --color-white／--color-black 兩個；
 *     color-gamut／display-p3 出現 0 次；ui-kit.html 的 style 屬性裡 0 個顏色字面值
 * G4  成對：gamut.css 每個 p3 段宣告的名字，在同一個選擇器的地板段都有（反向也成立，只算有 p3 段的那幾組）；印對數
 * G5  逐字：`_gg-tokens-2026-12-02.mjs --check` 對 bundle 的 tokens/gamut.css（bundle 值 ＝ 原站值）
 * G6  真的用到廣色域：p3 下有元素的值換回 sRGB 超出 [0,1]（數量印出），srgb 下 0 個
 * G7  雙重條件：gamut.css 每個 @media (color-gamut: p3) 都直接包在 @supports (color: color(display-p3 1 1 1)) 裡，
 *     而且條件裡只有自訂屬性（非自訂屬性宣告 0 個）；附反事實：自訂屬性換成瀏覽器算不出來的值時，computed 是繼承值不是地板
 * G8  孤島：深色頁裡 .light-theme 那塊的徽章字色 ＝ 淺色頁同一種徽章（兩個色域各比一次），且 ≠ 深色頁的徽章
 * G9  內插空間：srgb 下 .gl-frame 的 background-image 帶 `in oklab`（地板值是舊式 rgb，不寫會在 sRGB 內插）
 * G10 390 寬沒有元素超出視窗右緣（overflow-x:auto 容器裡的不算），document 也沒有橫向捲動
 * G11 對比（srgb 地板值、透明度疊到實際底色上算）：徽章字、程式碼上色 5 種＋行號、--gl-text-2／--gl-text-3 對底 ≥ 4.5，兩個主題
 * G12 焦點：:focus-visible 外框色 ＝ --gl-focus，對頁面底 ≥ 3
 * G13 色域面板（ui-kit 的示範元件）印的值 ＝ 色塊的 computed，主題用改 <html class> 切（不經過按鈕）
 */
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/gamut-lift'));
const results = []; const reds = [];
const claim = (id, ok, msg) => { results.push(`${ok ? '✓' : '✗'} ${id}  ${msg}`); if (!ok) reds.push(id); };
// 中途崩潰也要印出已量完的主張與 REDS（G-221：崩了就沒有 REDS 行，負向控制只能記 RUN、看不出哪條該紅的有沒有紅）
const crash = e => { console.log(results.join('\n')); console.log(`\n💥 主張腳本中途崩潰：${String(e && e.message || e).slice(0, 300)}`); console.log(`REDS=${[...reds, 'CRASH'].join(',')}`); process.exit(2); };
process.on('uncaughtException', crash); process.on('unhandledRejection', crash);

/* ── 原始碼主張（G3 G4 G5 G7 前半）──────────────────────────── */
const read = p => readFileSync(path.join(DIR, p), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const LIT = /#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/g;
{
  const files = ['tokens/roles.css', ...readdirSync(path.join(DIR, 'components')).filter(f => f.endsWith('.css')).map(f => 'components/' + f)];
  let lits = 0, gam = 0, vars = 0; const ex = [];
  for (const f of files) {
    const t = strip(read(f));
    for (const m of t.matchAll(LIT)) { lits++; if (ex.length < 4) ex.push(f + ':' + t.slice(Math.max(0, m.index - 30), m.index + 12).replace(/\s+/g, ' ')); }
    gam += (t.match(/color-gamut|display-p3/g) || []).length; vars += (t.match(/var\(--/g) || []).length;
  }
  const allowed = (strip(read('tokens/roles.css')).match(/--color-(white|black):\s*#[0-9a-f]{3,8}/gi) || []).length;
  const html = read('examples/ui-kit.html');
  const styleAttrs = [...html.matchAll(/style="([^"]*)"/g)].map(m => m[1]);
  const htmlLits = styleAttrs.filter(s => LIT.test(s)).length; LIT.lastIndex = 0;
  claim('G3', lits === allowed && allowed === 2 && gam === 0 && vars > 0 && htmlLits === 0,
    `元件＋角色層顏色字面值 ${lits}（允許 --color-white/black ${allowed}）、color-gamut/display-p3 ${gam}、var() 讀取 ${vars}、ui-kit style 屬性 ${styleAttrs.length} 個裡含字面值 ${htmlLits}${ex.length && lits !== allowed ? '｜' + ex.join(' ｜ ') : ''}`);
}
const gam = strip(read('tokens/gamut.css'));
{ // G4 G7：手寫括號平衡
  const blocks = src => { const out = []; let i = 0; while (i < src.length) { const ob = src.indexOf('{', i); if (ob < 0) break; let pre = src.slice(i, ob); const sc = pre.lastIndexOf(';'); if (sc >= 0) pre = pre.slice(sc + 1); let d = 1, j = ob + 1; while (j < src.length && d) { if (src[j] === '{') d++; else if (src[j] === '}') d--; j++; } out.push([pre.replace(/^[}\s]+/, '').trim(), src.slice(ob + 1, j - 1)]); i = j; } return out; };
  const decl = b => b.split(';').map(s => s.trim()).filter(s => s.includes(':')).map(s => s.slice(0, s.indexOf(':')).trim());
  const declV = b => b.split(';').map(s => s.trim()).filter(s => s.includes(':')).map(s => [s.slice(0, s.indexOf(':')).trim(), s.slice(s.indexOf(':') + 1).trim()]);
  const floor = new Map(), up = new Map(); let gates = 0, wrapped = 0, nonCustom = 0, supTotal = 0, p3InGate = 0;
  const P3V = /color\(display-p3 (?!1 1 1\))/g;   // 值裡的 display-p3（排除 @supports 條件本身那個 1 1 1）
  for (const [pre, body] of blocks(gam)) {
    if (pre.startsWith('@supports')) {
      supTotal++;
      const okSup = /^@supports\s*\(color:\s*color\(display-p3 1 1 1\)\)$/.test(pre);
      for (const [p2, b2] of blocks(body)) {
        if (/^@media\s*\(color-gamut:\s*p3\)$/.test(p2)) { gates++; if (okSup) wrapped++; p3InGate += (b2.match(P3V) || []).length;
          for (const [sel, b3] of blocks(b2)) for (const n of decl(b3)) { if (!n.startsWith('--')) nonCustom++; const k = sel.replace(/\s+/g, ' ') + '::' + n; up.set(k, 1); } }
      }
      continue;
    }
    if (pre.startsWith('@media')) { if (/color-gamut/.test(pre)) { gates++; for (const [sel, b3] of blocks(body)) for (const n of decl(b3)) { if (!n.startsWith('--')) nonCustom++; up.set(sel.replace(/\s+/g, ' ') + '::' + n, 1); } } continue; }
    for (const [n, v] of declV(body)) floor.set(pre.replace(/\s+/g, ' ') + '::' + n, v);
  }
  const upKeys = [...up.keys()]; const missFloor = upKeys.filter(k => !floor.has(k));
  // 缺升級：凡是地板宣告的透明度階（--名字-aN，值是顏色不是 var() 別名），除了原站本來就不分級的 --gray-a*，都要有同選擇器的 p3
  //   第一版只檢查「已經有 p3 段的那幾組」⇒ 整組升級被拿掉時那一組根本不在名單上、恆綠（寫負向控制時想到，G-227② 同形）
  const missUp = [...floor].filter(([k, v]) => { const n = k.split('::')[1]; return /^--(?!gray-)[a-z]+-a\d+$/.test(n) && !/^var\(/.test(v) && !up.has(k); }).map(([k]) => k);
  claim('G4', upKeys.length > 0 && missFloor.length === 0 && missUp.length === 0,
    `p3 段宣告 ${upKeys.length} 個、同選擇器有地板 ${upKeys.length - missFloor.length}；透明度階（gray 除外、別名除外）地板缺 p3 的 ${missUp.length}${missFloor.length ? '｜缺地板：' + missFloor.slice(0, 3).join(' ') : ''}${missUp.length ? '｜缺升級：' + missUp.slice(0, 3).join(' ') : ''}`);
  // 條件外的 display-p3 值：負向控制 no-media-gate（@media (color-gamut: p3) 換成 @media all）第一輪 G7a 綠 —— 換掉的那段不算 gate、也就不被檢查
  const p3All = (gam.match(P3V) || []).length;
  claim('G7a', gates > 0 && wrapped === gates && nonCustom === 0 && p3All === p3InGate, `color-gamut 條件 ${gates} 個、直接包在 @supports (color: color(display-p3 1 1 1)) 裡 ${wrapped}、條件內非自訂屬性 ${nonCustom}（@supports 共 ${supTotal}）；display-p3 值 ${p3All} 個、在 color-gamut 條件內 ${p3InGate}`);
}
{ // G5
  let ok = false, out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_gg-tokens-2026-12-02.mjs'), '--check', '--out', path.join(DIR, 'tokens/gamut.css')], { encoding: 'utf8' }); ok = /✓/.test(out); } catch (e) { out = String(e.stdout || e.message); }
  claim('G5', ok, out.trim().split('\n').pop());
}

/* ── 瀏覽器主張 ───────────────────────────────────────────── */
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(DIR) || !existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(readFileSync(p)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ggc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsUrl; for (let i = 0; i < 60 && !wsUrl; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsUrl = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(300); }
const sock = new WebSocket(wsUrl); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('evaluate: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');

const HELP = String.raw`
window.__gg = (() => {
  const P = ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','outlineColor','fill','stroke','backgroundImage','textDecorationColor'];
  const toLin = c => { const a = Math.abs(c); return Math.sign(c) * (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4); };
  const oogP3 = (r, g, b) => { const [R, G, B] = [r, g, b].map(toLin); return [1.2249401 * R - 0.2249404 * G, -0.0420569 * R + 1.0420571 * G, -0.0196376 * R - 0.0786361 * G + 1.0982735 * B].some(v => v < -0.002 || v > 1.002); };
  const els = () => [...document.querySelectorAll('body, body *')].filter(e => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width >= 1 && r.height >= 1 && e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }); });
  // checkVisibility：第二輪 G1 紅在 390 收起的 <details> 選單裡那顆主題鈕 —— 收起的內容被略過算繪（content-visibility），
  //   它的 color 過場停在內插中途（oklab(…)），getBoundingClientRect 卻不是 0。使用者看不到它，不算「被畫出來的顏色」
  const sig = () => els().map(e => { const cs = getComputedStyle(e); return P.map(p => cs[p]); });
  const rgba = s => { const m = s.match(/rgba?\(([^)]*)\)/); if (!m) return null; const t = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return [t[0] / 255, t[1] / 255, t[2] / 255, t[3] ?? 1]; };
  const over = (f, b) => { const a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; };
  const L = c => { const [r, g, b] = c.slice(0, 3).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const norm = v => { const d = document.createElement('i'); d.style.color = v; document.body.append(d); const o = getComputedStyle(d).color; d.remove(); return o; };
  return { P, oogP3, sig, rgba, over, cr, norm, els };
})();`;

async function load(w, h, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: BASE + '/examples/ui-kit.html' });
  await sleep(1200);
  await ev(HELP);
}
// 等待 > 元件最長的 color transition（.2s）：第一輪 250ms 量到 390 深色頁 23 個 oklab(…) —— 是 p3→srgb 切換後過場的中間值
//   （換了色域，token 值變了，transition 照樣跑；量到的是內插中的顏色，不是地板值）
const SETTLE = 700;
const media = async gamut => { await send('Emulation.setEmulatedMedia', { features: [{ name: 'color-gamut', value: gamut }] }); await sleep(SETTLE); };
const theme = async dark => { await ev(`document.documentElement.classList.toggle('dark', ${dark}); 0`); await sleep(SETTLE); };

// 分級 token 的地板值（瀏覽器正規化後的字串），從 bundle 的 gamut.css 讀：有 p3 段的名字 × 它的地板值
const floorVals = (() => {
  const names = new Set([...gam.matchAll(/@media\s*\(color-gamut:\s*p3\)\s*\{([\s\S]*?)\}\s*\}/g)].flatMap(m => [...m[1].matchAll(/(--[\w-]+)\s*:/g)].map(x => x[1])));
  const vals = new Set();
  const noGate = gam.replace(/@supports[^{]*\{\s*@media[^{]*\{[\s\S]*?\}\s*\}\s*\}/g, '');
  for (const m of noGate.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))/g)) if (names.has(m[1])) vals.add(m[2]);
  return { names: names.size, vals: [...vals] };
})();

let g1Els = 0, g1Bad = 0; const g1Ex = [];
let g2Checked = 0, g2Stuck = 0; const g2Ex = [];
let g6p3 = 0, g6srgb = 0;
const badge = {};
for (const [w, h, mob] of [[1280, 900, false], [390, 844, true]]) {
  await load(w, h, mob);
  const floorNorm = await ev(`JSON.stringify(${JSON.stringify(floorVals.vals)}.map(__gg.norm))`).then(JSON.parse);
  const FN = new Set(floorNorm.filter(v => !/,\s*0\)$/.test(v)));   // 全透明不是顏色：rgba(…, 0) 在兩個色域都是「什麼都不畫」，排除（第一輪 774 個『沒換』全是預設透明底）
  for (const dark of [true, false]) {
    await theme(dark);
    await media('srgb');
    const a = await ev(`__gg.sig()`);
    const tags = await ev(`__gg.els().map(e => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ').join('.') : ''))`);
    const oogS = await ev(`__gg.sig().flat().join('|').match(/color\\(display-p3 [^)]*\\)/g)?.filter(s => { const t = s.slice(18, -1).split(/[\\s\\/]+/).map(Number); return __gg.oogP3(t[0], t[1], t[2]); }).length || 0`);
    g6srgb += oogS;
    g1Els += a.length;
    a.forEach((row, i) => row.forEach((v, k) => { if (/display-p3|oklch\(|oklab\(/.test(v)) { g1Bad++; if (g1Ex.length < 3) g1Ex.push(`${w}/${dark ? 'dark' : 'light'} #${i} ${tags[i]} ${['color','bg','bt','br','bb','bl','outline','fill','stroke','bgimg','deco'][k]} ${v.slice(0, 50)}`); } }));
    const fb = await ev(`[...document.querySelectorAll('.gl-frame')].map(e => getComputedStyle(e).backgroundImage)`);
    if (dark && w === 1280) badge.frameSrgb = fb;
    badge[`${w}-${dark}-srgb`] = await ev(`JSON.stringify([...document.querySelectorAll('.gl-badge')].map(b => [b.className, !!b.closest('.light-theme'), getComputedStyle(b).color]))`).then(JSON.parse);
    await media('p3');
    const b = await ev(`__gg.sig()`);
    if (a.length !== b.length) { g2Stuck++; g2Ex.push(`${w}/${dark} DOM 長度變了`); }
    a.forEach((row, i) => row.forEach((v, k) => {
      const parts = (v.match(/rgba?\([^)]*\)/g) || []); if (!parts.some(p => FN.has(p))) return;
      g2Checked++;
      if (b[i] && b[i][k] === v) { g2Stuck++; if (g2Ex.length < 4) g2Ex.push(`${w}/${dark ? 'dark' : 'light'} #${i} ${['color','bg','bt','br','bb','bl','outline','fill','stroke','bgimg','deco'][k]} ${v.slice(0, 40)}`); }
    }));
    g6p3 += await ev(`__gg.sig().flat().join('|').match(/color\\(display-p3 [^)]*\\)/g)?.filter(s => { const t = s.slice(18, -1).split(/[\\s\\/]+/).map(Number); return __gg.oogP3(t[0], t[1], t[2]); }).length || 0`);
    badge[`${w}-${dark}-p3`] = await ev(`JSON.stringify([...document.querySelectorAll('.gl-badge')].map(b => [b.className, !!b.closest('.light-theme'), getComputedStyle(b).color]))`).then(JSON.parse);
  }
  if (w === 390) {
    await theme(true); await media('srgb');
    // 🔴 W 用設定的 390，不用 innerWidth：mobile 模擬下內容比裝置寬時，版面視窗會被撐寬（第三輪印出 413／413 卻判綠，G-224 同型）
    const ov = await ev(`(() => { const W = 390; const bad = []; for (const e of __gg.els()) { let p = e.parentElement, inScroll = false; while (p) { if (/auto|scroll/.test(getComputedStyle(p).overflowX)) { inScroll = true; break; } p = p.parentElement; } if (inScroll) continue; const r = e.getBoundingClientRect(); if (r.right > W + 1) bad.push((e.className || e.tagName) + ' ' + Math.round(r.right)); } return { bad, doc: document.documentElement.scrollWidth, W }; })()`);
    claim('G10', ov.bad.length === 0 && ov.doc <= ov.W, `390 寬：超出右緣的元素 ${ov.bad.length}${ov.bad.length ? '（' + ov.bad.slice(0, 3).join(' ｜ ') + '）' : ''}、document.scrollWidth ${ov.doc}／視窗 ${ov.W}`);
  }
}
claim('G1', g1Els > 0 && g1Bad === 0, `srgb 模擬 4 種（2 寬 × 2 主題）共量 ${g1Els} 個元素，上色值含 display-p3／oklch 的屬性 ${g1Bad}${g1Ex.length ? '｜' + g1Ex.join(' ｜ ') : ''}`);
claim('G2', g2Checked > 0 && g2Stuck === 0, `分級 token ${floorVals.names} 個名字的地板值 ${floorVals.vals.length} 種；頁上讀到地板值的屬性 ${g2Checked} 個、p3 下沒換的 ${g2Stuck}${g2Ex.length ? '｜' + g2Ex.join(' ｜ ') : ''}`);
claim('G6', g6p3 > 0 && g6srgb === 0, `p3 下換回 sRGB 會超出 [0,1] 的值 ${g6p3} 個（4 種）、srgb 下 ${g6srgb}`);
{ // G8 孤島
  let pairs = 0, same = 0, diffDark = 0; const ex = [];
  for (const g of ['srgb', 'p3']) {
    const dk = badge[`1280-true-${g}`], lt = badge[`1280-false-${g}`];
    const island = dk.filter(x => x[1]); const lightMain = lt.filter(x => !x[1]); const darkMain = dk.filter(x => !x[1]);
    for (const [cls, , col] of island) {
      const ref = lightMain.find(x => x[0] === cls); const dref = darkMain.find(x => x[0] === cls); if (!ref) continue;
      pairs++; if (ref[2] === col) same++; else if (ex.length < 2) ex.push(`${g} ${cls}: 孤島 ${col} ≠ 淺色頁 ${ref[2]}`);
      if (dref && dref[2] !== col) diffDark++;
    }
  }
  claim('G8', pairs >= 5 && same === pairs && diffDark === pairs, `深色頁 .light-theme 孤島徽章 ${pairs} 對（兩個色域）：與淺色頁同色 ${same}、與深色頁不同 ${diffDark}${ex.length ? '｜' + ex.join(' ｜ ') : ''}`);
}
claim('G9', badge.frameSrgb.length > 0 && badge.frameSrgb.every(s => /in oklab/.test(s)), `srgb 下 .gl-frame ${badge.frameSrgb.length} 個的 background-image 帶 in oklab：${badge.frameSrgb.filter(s => /in oklab/.test(s)).length}｜例 ${String(badge.frameSrgb[0]).slice(0, 70)}`);

// G7 反事實：自訂屬性的值在 @supports 外被換成算不出來的東西 ⇒ 不是退回地板
{
  await send('Page.navigate', { url: 'data:text/html,' + encodeURIComponent('<style>:root{--c:rgb(200 0 0)}@media all{:root{--c:color(not-a-space 1 0 0)}}.p{color:rgb(0 0 255)}.a{color:var(--c)}</style><div class=p><span class=a>x</span></div>') });
  await sleep(500);
  const v = await ev(`getComputedStyle(document.querySelector('.a')).color`);
  claim('G7b', v === 'rgb(0, 0, 255)', `反事實：條件內把 token 換成 color(not-a-space …) ⇒ computed ${v}（＝父層繼承的藍，不是地板的 rgb(200,0,0)）—— 所以 @supports 那一層不能省`);
}
// G13 色域面板的字跟著主題走（不經過按鈕、直接改 <html class>）
{
  await load(1280, 900, false); await media('srgb');
  let rows = 0, stale = 0;
  for (const dark of [false, true, false]) {
    await theme(dark);
    const r = await ev(`[...document.querySelectorAll('.gl-gamut li')].map(li => [li.querySelector('code').textContent, getComputedStyle(li.querySelector('.gl-gamut__chip')).backgroundColor])`);
    rows += r.length; stale += r.filter(([t, c]) => t !== c).length;
  }
  claim('G13', rows > 0 && stale === 0, `直接改 <html class> 三次（淺→深→淺）：色域面板 ${rows} 列、字與色塊 computed 不符 ${stale}`);
}
// G11 G12 對比與焦點（srgb、1280）
await load(1280, 900, false); await media('srgb');
for (const dark of [true, false]) {
  await theme(dark);
  await ev(`document.activeElement && document.activeElement.blur(); 0`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(150);
  const r = await ev(`(() => {
    const g = __gg, cs = getComputedStyle(document.body); const bg = g.rgba(cs.backgroundColor); const out = { min: 99, ex: [] };
    // 植入把廣色域字面值放進元件時 rgba() 解析不到 ⇒ 第一輪 over(null) 整支崩成 RUN（G-221 同形）；改成記一筆不合格
    const chk = (name, fg, b) => { if (!fg || !b) { out.min = 0; out.ex.push(name + ' 不是 sRGB 值（無法算對比）'); return; } const c = g.cr(g.over(fg, b), b); if (c < out.min) out.min = c; if (c < 4.5) out.ex.push(name + ' ' + c.toFixed(2)); };
    for (const b of document.querySelectorAll('.gl-badge')) { if (b.closest('.light-theme') && ${dark}) continue; const s = getComputedStyle(b); const bbg = g.rgba(s.backgroundColor); const bb = bbg && g.over(bbg, bg); chk(b.className.split(' ')[1], g.rgba(s.color), bb); }
    const probe = document.createElement('span'); document.body.append(probe);
    for (const s of document.querySelectorAll('.gl-code pre .s, .gl-code pre .k, .gl-code pre .f, .gl-code pre .n, .gl-code pre .c')) chk('syn.' + s.className, g.rgba(getComputedStyle(s).color), bg);
    const ln = document.querySelector('.gl-code pre .ln'); if (ln) chk('行號', g.rgba(getComputedStyle(ln, '::before').color), bg);
    for (const v of ['--gl-text-2', '--gl-text-3']) { probe.style.color = 'var(' + v + ')'; chk(v, g.rgba(getComputedStyle(probe).color), bg); }
    probe.remove();
    const a = document.activeElement; probe.style.color = 'var(--gl-focus)'; document.body.append(probe);
    const oc = getComputedStyle(a, null).outlineColor; const want = getComputedStyle(probe).color; probe.remove();
    out.focus = { oc, want, c: g.rgba(oc) ? g.cr(g.over(g.rgba(oc), bg), bg) : 0, ow: getComputedStyle(a).outlineWidth, os: getComputedStyle(a).outlineStyle };
    return out; })()`);
  claim(`G11${dark ? 'd' : 'l'}`, r.ex.length === 0 && r.min < 99, `${dark ? '深色' : '淺色'}：徽章字＋text-2／text-3 疊到底色後最低對比 ${r.min.toFixed(2)}${r.ex.length ? '｜未達 4.5：' + r.ex.join(' ｜ ') : ''}`);
  // 第一輪用 a.focus()：程式觸發的焦點不中 :focus-visible ⇒ outline none（量測錯，不是 bundle 錯）。改成 CDP 送 Tab，量 activeElement
  claim(`G12${dark ? 'd' : 'l'}`, r.focus.oc === r.focus.want && r.focus.os === 'solid' && r.focus.c >= 3, `${dark ? '深色' : '淺色'}：焦點外框 ${r.focus.os} ${r.focus.ow} ${r.focus.oc}（--gl-focus ${r.focus.want}），對頁面底 ${r.focus.c.toFixed(2)}`);
}

kill();
console.log(results.join('\n'));
console.log(`\n主張 ${results.length - reds.length}/${results.length}`);
console.log(`REDS=${reds.join(',')}`);
process.exit(reds.length ? 1 : 0);
