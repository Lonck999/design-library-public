#!/usr/bin/env node
/* _hf-claims-2026-12-03.mjs — hex-floor 的主張（真瀏覽器＋讀原始碼）
 * 用法：node scripts/_hf-claims-2026-12-03.mjs [bundle 目錄，預設 bundles/hex-floor]
 *   最後一行印 `REDS=<逗號分隔>`（全綠印 REDS=），負向控制讀這一行；中途崩潰印已量完的主張＋`CRASH`（G-221／G-230⑤）
 * 頁面用 node:http 臨時伺服（file:// 下 cssRules 擲 SecurityError，G-98）。
 * 視窗：1280×900、390×844 × 主題 dark／light（同時切 html 的 .dark 與 .light）× 色域 srgb／p3（CDP Emulation.setEmulatedMedia color-gamut）。
 * 主張的元素一律用結構／aria 鉤子找（G-225①：不用受測的 class 名）。
 *
 * H1  地板：srgb 模擬下，8 種組合裡 0 個元素的上色 computed 值含 oklch(／oklab(／display-p3（被量元素數 > 0）
 * H2  升級：srgb 下上色值「等於某個分級階的地板值」的屬性（數量由頁面量，> 0），p3 下全部改變（卡在地板的 0）
 * H2b 不分級：srgb 下只等於「沒有升級的階」地板值的屬性（> 0），p3 下全部不變
 * H3  色盤私有：roles.css＋components/*.css＋ui-kit.html 讀 var(--color-…) 0 處；那幾個檔顏色字面值 0、color-gamut／oklch 0；var() 讀取 > 0
 * H4  成對：gamut.css 每個升級名字在同一個選擇器（:root）有地板；每個地板 var(--color-X) 在 palette.css 有 X；palette.css 的值全是 hex
 * H5  逐字：`_hf-tokens-2026-12-03.mjs --check <bundle>` exit 0（bundle 值 ＝ 產生器從原站抄出的值）
 * H6  只分級 sRGB 畫不出來的：gamut.css 每個 oklch 升級換回 sRGB 都超出 [0,1]（數量從檔案數，> 0）；頁上 p3 下有超出值、srgb 下 0
 * H7a 雙重條件：每個 @media (color-gamut: p3) 直接包在 @supports (color: oklch(0% 0 0)) 裡；條件內非自訂屬性 0；全檔 oklch( 值數 ＝ 條件內的數
 * H7b 反事實：條件內把 token 換成算不出來的值 ⇒ computed 是父層繼承值，不是地板
 * H8  孤島：深色頁 .light 孤島（aria-label 找）的連結字色 ＝ 淺色頁正文連結（兩個色域各比），且 ≠ 深色頁正文連結
 * H9  同一個橘：h1 左線、主按鈕底、圖例 p99.9 圓點在每種組合下 computed 相同（原站 h1 讀色盤、按鈕讀別名 ⇒ P3 上不同）
 * H10 390 寬：沒有元素超出 390（跟常數比，不跟 innerWidth，G-224③／G-230⑤）、document.scrollWidth ≤ 390
 * H11 對比（srgb 地板值）：正文、次要字、連結、按鈕字對按鈕底、公告字對公告底、作用中／非作用分頁 ≥ 4.5，兩個主題
 * H12 焦點：送 Tab 後 :focus-visible 外框 ＝ --hf-focus、對頁面底 ≥ 3，兩個主題
 * H6b 分級的階 ＝ 原站升級裡超出 sRGB 的那幾階（從 capture 算，不從受測的 gamut.css 算）
 * H13 色域面板：換色域後先讀（監聽）、再直接改 <html class>（observer）：每列印的值 ＝ 色塊 computed；狀態字跟 matchMedia 一致；主題鈕的字跟 class 一致
 * H14 分頁：→ 鍵換到下一個，aria-selected 只有一個 true、可見面板只有一個且是它控制的、焦點跟過去
 */
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/hex-floor'));
const results = []; const reds = [];
const claim = (id, ok, msg) => { results.push(`${ok ? '✓' : '✗'} ${id}  ${msg}`); if (!ok) reds.push(id); };
const crash = e => { console.log(results.join('\n')); console.log(`\n💥 主張腳本中途崩潰：${String(e && e.message || e).slice(0, 300)}`); console.log(`REDS=${[...reds, 'CRASH'].join(',')}`); process.exit(2); };
process.on('uncaughtException', crash); process.on('unhandledRejection', crash);

const read = p => readFileSync(path.join(DIR, p), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const LIT = /#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/g;

/* ── 原始碼主張 ── */
{ // H3
  const files = ['tokens/roles.css', ...readdirSync(path.join(DIR, 'components')).filter(f => f.endsWith('.css')).map(f => 'components/' + f)];
  let lits = 0, gamut = 0, vars = 0, pal = 0; const ex = [];
  for (const f of files) {
    const t = strip(read(f));
    for (const m of t.matchAll(LIT)) { lits++; if (ex.length < 3) ex.push(f + ':' + t.slice(Math.max(0, m.index - 25), m.index + 12).replace(/\s+/g, ' ')); }
    gamut += (t.match(/color-gamut|oklch|display-p3/g) || []).length; vars += (t.match(/var\(--/g) || []).length;
    pal += (t.match(/var\(--color-/g) || []).length;
  }
  const html = read('examples/ui-kit.html');
  pal += (html.match(/var\(--color-/g) || []).length;
  const styleAttrs = [...html.matchAll(/style="([^"]*)"/g)].map(m => m[1]);
  const htmlLits = styleAttrs.filter(s => { LIT.lastIndex = 0; return LIT.test(s); }).length;
  claim('H3', lits === 0 && gamut === 0 && pal === 0 && vars > 0 && htmlLits === 0,
    `角色＋元件層：顏色字面值 ${lits}、color-gamut/oklch/display-p3 ${gamut}、讀色盤 var(--color-…) ${pal}（含 ui-kit）、var() 讀取 ${vars}；ui-kit style 屬性 ${styleAttrs.length} 個裡含字面值 ${htmlLits}${ex.length ? '｜' + ex.join(' ｜ ') : ''}`);
}
const gam = strip(read('tokens/gamut.css'));
const palCss = strip(read('tokens/palette.css'));
const blocks = src => { const out = []; let i = 0; while (i < src.length) { const ob = src.indexOf('{', i); if (ob < 0) break; let pre = src.slice(i, ob); const sc = pre.lastIndexOf(';'); if (sc >= 0) pre = pre.slice(sc + 1); let d = 1, j = ob + 1; while (j < src.length && d) { if (src[j] === '{') d++; else if (src[j] === '}') d--; j++; } out.push([pre.replace(/^[}\s]+/, '').trim(), src.slice(ob + 1, j - 1)]); i = j; } return out; };
const declV = b => b.split(';').map(s => s.trim()).filter(s => s.includes(':')).map(s => [s.slice(0, s.indexOf(':')).trim(), s.slice(s.indexOf(':') + 1).trim()]);
const floor = new Map(), up = new Map(); let gates = 0, wrapped = 0, nonCustom = 0, okIn = 0;
for (const [pre, body] of blocks(gam)) {
  if (pre.startsWith('@supports')) {
    const okSup = /^@supports\s*\(color:\s*oklch\(0% 0 0\)\)$/.test(pre);
    for (const [p2, b2] of blocks(body)) if (/^@media\s*\(color-gamut:\s*p3\)$/.test(p2)) { gates++; if (okSup) wrapped++; okIn += (b2.match(/oklch\(/g) || []).length;
      for (const [sel, b3] of blocks(b2)) for (const [n, v] of declV(b3)) { if (!n.startsWith('--')) nonCustom++; up.set(sel.replace(/\s+/g, ' ') + '::' + n, v); } }
    continue;
  }
  if (pre.startsWith('@media')) { if (/color-gamut/.test(pre)) { gates++; for (const [sel, b3] of blocks(body)) for (const [n, v] of declV(b3)) { if (!n.startsWith('--')) nonCustom++; up.set(sel.replace(/\s+/g, ' ') + '::' + n, v); } } continue; }
  for (const [n, v] of declV(body)) floor.set(pre.replace(/\s+/g, ' ') + '::' + n, v);
}
const palette = new Map(declV(blocks(palCss).map(b => b[1]).join(';')));
{ // H4
  const missFloor = [...up.keys()].filter(k => !floor.has(k));
  const floorRefs = [...floor.values()].map(v => (v.match(/^var\((--color-[\w-]+)\)$/) || [])[1]);
  const notVar = floorRefs.filter(x => !x).length; const missPal = floorRefs.filter(x => x && !palette.has(x));
  const nonHex = [...palette.values()].filter(v => !/^#[0-9a-f]{3,8}$/i.test(v)).length;
  claim('H4', up.size > 0 && floor.size > 0 && missFloor.length === 0 && notVar === 0 && missPal.length === 0 && nonHex === 0 && palette.size > 0,
    `升級 ${up.size} 個、同選擇器有地板 ${up.size - missFloor.length}；地板 ${floor.size} 個、不是 var(--color-…) 的 ${notVar}、指向色盤沒有的 ${missPal.length}${missPal.length ? '（' + missPal.slice(0, 3).join(' ') + '）' : ''}；色盤 ${palette.size} 個、非 hex ${nonHex}`);
}
const okAll = (gam.match(/oklch\(/g) || []).length - (gam.match(/@supports\s*\(color:\s*oklch\(0% 0 0\)\)/g) || []).length;
claim('H7a', gates > 0 && wrapped === gates && nonCustom === 0 && okAll === okIn, `color-gamut 條件 ${gates} 個、直接包在 @supports (color: oklch(0% 0 0)) 裡 ${wrapped}、條件內非自訂屬性 ${nonCustom}；全檔 oklch 值 ${okAll}、在條件內 ${okIn}`);
{ // H5
  let ok = false, out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_hf-tokens-2026-12-03.mjs'), '--check', DIR], { encoding: 'utf8' }); ok = true; } catch (e) { out = String(e.stdout || e.message); }
  claim('H5', ok, out.trim().split('\n').join(' ｜ ').slice(0, 260));
}
// H6 前半：升級值換回 sRGB 都超出
const oklab2linsrgb = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; };
const oogOklch = v => { const m = v.match(/oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)/); if (!m) return null; const [L, C, h] = [+m[1] / 100, +m[2], +m[3]]; return oklab2linsrgb([L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)]).some(x => x < -0.002 || x > 1.002); };
const upVals = [...up.values()]; const inGamut = [...up].filter(([, v]) => oogOklch(v) !== true).map(([k]) => k.split('::')[1]);
const gradedNames = new Set([...up.keys()].map(k => k.split('::')[1]));
// 「哪些階該分級」從原站 capture 算（原站升級裡換回 sRGB 超出的那幾個），不從受測的 gamut.css 算：
//   負向控制 grade-yellow 第一輪 H2b 綠 —— 植入把黃加進升級，黃就跟著被歸到「分級」那一邊，H2b 的集合由受測物自己決定（G-230⑦ 同形）
const capCss = readFileSync(path.join(ROOT, 'captures/planetscale-gamut/styles.css'), 'utf8');
const capGate = capCss.slice(capCss.search(/@media\s*\(\s*color-gamut\s*:\s*p3\s*\)/)); const capBody = capGate.slice(0, capGate.indexOf('}'));
const expectGraded = new Set([...capBody.matchAll(/--([a-z]+-\d+)\s*:\s*(oklch\([^)]*\))/g)].filter(m => oogOklch(m[2]) === true).map(m => '--' + m[1]));
const ungradedNames = [...floor.keys()].map(k => k.split('::')[1]).filter(n => !expectGraded.has(n));
{ const extra = [...gradedNames].filter(n => !expectGraded.has(n)), miss = [...expectGraded].filter(n => !gradedNames.has(n));
  claim('H6b', expectGraded.size > 0 && extra.length === 0 && miss.length === 0, `原站升級裡超出 sRGB 的 ${expectGraded.size} 階 ＝ bundle 分級的 ${gradedNames.size} 階：多的 ${extra.length}${extra.length ? '（' + extra.join(' ') + '）' : ''}、少的 ${miss.length}${miss.length ? '（' + miss.join(' ') + '）' : ''}`); }

/* ── 瀏覽器 ── */
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(DIR) || !existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(readFileSync(p)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-hfc-'));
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
window.__hf = (() => {
  const P = ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','outlineColor','fill','stroke','backgroundImage','textDecorationColor','boxShadow'];
  const els = () => [...document.querySelectorAll('body, body *')].filter(e => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width >= 1 && r.height >= 1 && e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }); });
  const sig = () => els().map(e => { const cs = getComputedStyle(e); return P.map(p => cs[p]); });
  const toLin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const rgba = s => { const m = s && s.match(/^rgba?\(([^)]*)\)$/); if (!m) return null; const t = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return [t[0] / 255, t[1] / 255, t[2] / 255, t[3] ?? 1]; };
  const over = (f, b) => { const a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; };
  const L = c => { const [r, g, b] = c.slice(0, 3).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const tokenVal = n => { const d = document.createElement('i'); d.style.color = 'var(' + n + ')'; document.body.append(d); const o = getComputedStyle(d).color; d.remove(); return o; };
  return { P, sig, rgba, over, cr, els, tokenVal };
})();`;
async function load(w, h, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: BASE + '/examples/ui-kit.html' });
  await sleep(1200);
  await ev(HELP);
}
const SETTLE = 500;   // > 最長 transition .15s（G-230④ⓐ）
const media = async gamut => { await send('Emulation.setEmulatedMedia', { features: [{ name: 'color-gamut', value: gamut }, { name: 'prefers-color-scheme', value: 'light' }] }); await sleep(SETTLE); };
const theme = async dark => { await ev(`document.documentElement.classList.toggle('dark', ${dark}); document.documentElement.classList.toggle('light', ${!dark}); 0`); await sleep(SETTLE); };
const WIDE = /oklch\(|oklab\(|display-p3/;
const OOGP = String.raw`(s => (s.match(/oklch\([^)]*\)/g) || []).filter(v => { const t = v.slice(6, -1).split(/[\s\/]+/).map(x => x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x)); const [L, C, h] = t; const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, q = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q].some(x => x < -0.002 || x > 1.002); }).length)`;

let h1Els = 0, h1Bad = 0; const h1Ex = [];
let h2Checked = 0, h2Stuck = 0; const h2Ex = [];
let h2bChecked = 0, h2bMoved = 0; const h2bEx = [];
let h6p3 = 0, h6srgb = 0;
const links = {}; const orange = []; const PN = ['color', 'bg', 'bt', 'br', 'bb', 'bl', 'outline', 'fill', 'stroke', 'bgimg', 'deco', 'shadow'];
for (const [w, h, mob] of [[1280, 900, false], [390, 844, true]]) {
  await load(w, h, mob);
  await media('srgb');
  // gF 也用原站算出的預期集合：第二輪 grade-yellow 仍綠 —— gF 用 gamut.css 的分級名字，植入的黃進了 gF，uF 再把 gF 的值濾掉 ⇒ 黃還是不在 H2b 量的範圍（①的第二處）
  const gF = new Set(await ev(`${JSON.stringify([...expectGraded])}.map(__hf.tokenVal)`));
  const uF = new Set((await ev(`${JSON.stringify(ungradedNames)}.map(__hf.tokenVal)`)).filter(v => !gF.has(v) && !/,\s*0\)$/.test(v)));
  for (const v of [...gF]) if (/,\s*0\)$/.test(v)) gF.delete(v);
  for (const dark of [true, false]) {
    await theme(dark); await media('srgb');
    const a = await ev(`__hf.sig()`);
    h6srgb += await ev(`${OOGP}(__hf.sig().flat().join('|'))`);
    h1Els += a.length;
    a.forEach((row, i) => row.forEach((v, k) => { if (WIDE.test(v)) { h1Bad++; if (h1Ex.length < 3) h1Ex.push(`${w}/${dark ? 'dark' : 'light'} #${i} ${PN[k]} ${v.slice(0, 50)}`); } }));
    const rd = async () => ev(`(() => { const main = document.querySelector('main section p a'); const isl = document.querySelector('[aria-label="淺色孤島"] p a');
      const h1 = document.querySelector('main h1'); const btn = document.querySelector('header > div:last-child > a:last-child'); const dot = document.querySelector('figure ul li:last-child');
      return { main: getComputedStyle(main).color, isl: getComputedStyle(isl).color, h1: getComputedStyle(h1).borderLeftColor, btn: getComputedStyle(btn).backgroundColor, dot: getComputedStyle(dot, '::before').backgroundColor }; })()`);
    const ra = await rd(); links[`${w}-${dark}-srgb`] = ra; orange.push([`${w}/${dark ? 'dark' : 'light'}/srgb`, ra]);
    await media('p3');
    const b = await ev(`__hf.sig()`);
    if (a.length !== b.length) { h2Stuck++; h2Ex.push(`${w}/${dark} DOM 長度變了`); }
    a.forEach((row, i) => row.forEach((v, k) => {
      const parts = v.match(/rgba?\([^)]*\)/g) || [];
      if (parts.some(p => gF.has(p))) { h2Checked++; if (b[i] && b[i][k] === v) { h2Stuck++; if (h2Ex.length < 4) h2Ex.push(`${w}/${dark ? 'dark' : 'light'} #${i} ${PN[k]} ${v.slice(0, 40)}`); } }
      else if (parts.length && parts.some(p => uF.has(p)) && parts.every(p => uF.has(p) || /,\s*0\)$/.test(p))) { h2bChecked++; if (b[i] && b[i][k] !== v) { h2bMoved++; if (h2bEx.length < 4) h2bEx.push(`${w}/${dark ? 'dark' : 'light'} #${i} ${PN[k]} ${v.slice(0, 30)} → ${String(b[i][k]).slice(0, 40)}`); } }
    }));
    h6p3 += await ev(`${OOGP}(__hf.sig().flat().join('|'))`);
    const rb = await rd(); links[`${w}-${dark}-p3`] = rb; orange.push([`${w}/${dark ? 'dark' : 'light'}/p3`, rb]);
  }
  if (w === 390) {
    await theme(true); await media('srgb');
    const ov = await ev(`(() => { const W = 390; const bad = []; for (const e of __hf.els()) { let p = e.parentElement, inScroll = false; while (p) { if (/auto|scroll/.test(getComputedStyle(p).overflowX)) { inScroll = true; break; } p = p.parentElement; } if (inScroll) continue; const r = e.getBoundingClientRect(); if (r.right > W + 1) bad.push((typeof e.className === 'string' && e.className || e.tagName) + ' ' + Math.round(r.right)); } return { bad, doc: document.documentElement.scrollWidth, W }; })()`);
    claim('H10', ov.bad.length === 0 && ov.doc <= ov.W, `390 寬：超出右緣的元素 ${ov.bad.length}${ov.bad.length ? '（' + ov.bad.slice(0, 3).join(' ｜ ') + '）' : ''}、document.scrollWidth ${ov.doc}／${ov.W}`);
  }
}
claim('H1', h1Els > 0 && h1Bad === 0, `srgb 模擬 4 種（2 寬 × 2 主題）共量 ${h1Els} 個元素，上色值含 oklch(／oklab(／display-p3 的屬性 ${h1Bad}${h1Ex.length ? '｜' + h1Ex.join(' ｜ ') : ''}`);
claim('H2', h2Checked > 0 && h2Stuck === 0, `該分級的 ${expectGraded.size} 階（原站算）；頁上讀到其地板值的屬性 ${h2Checked} 個、p3 下沒換的 ${h2Stuck}${h2Ex.length ? '｜' + h2Ex.join(' ｜ ') : ''}`);
claim('H2b', h2bChecked > 0 && h2bMoved === 0, `不分級 ${ungradedNames.length} 階；頁上只讀到它們地板值的屬性 ${h2bChecked} 個、p3 下變了的 ${h2bMoved}${h2bEx.length ? '｜' + h2bEx.join(' ｜ ') : ''}`);
claim('H6', upVals.length > 0 && inGamut.length === 0 && h6p3 > 0 && h6srgb === 0, `升級 ${upVals.length} 個裡換回 sRGB 沒超出的 ${inGamut.length}${inGamut.length ? '（' + inGamut.join(' ') + '）' : ''}；頁上 p3 下超出 sRGB 的值 ${h6p3} 個（4 種）、srgb 下 ${h6srgb}`);
{ // H8
  let pairs = 0, ok = 0; const ex = [];
  for (const g of ['srgb', 'p3']) for (const w of [1280, 390]) {
    const dk = links[`${w}-true-${g}`], lt = links[`${w}-false-${g}`]; if (!dk || !lt) continue;
    pairs++; if (dk.isl === lt.main && dk.isl !== dk.main) ok++; else if (ex.length < 2) ex.push(`${w}/${g}: 孤島 ${dk.isl}｜淺色頁 ${lt.main}｜深色頁 ${dk.main}`);
  }
  claim('H8', pairs === 4 && ok === pairs, `深色頁 .light 孤島的連結 ${pairs} 組（2 寬 × 2 色域）：＝淺色頁且 ≠ 深色頁 ${ok}${ex.length ? '｜' + ex.join(' ｜ ') : ''}`);
}
{ // H9
  const bad = orange.filter(([, r]) => !(r.h1 === r.btn && r.btn === r.dot));
  const p3o = orange.find(([k]) => k.endsWith('/p3'))?.[1].btn;
  claim('H9', orange.length === 8 && bad.length === 0 && /oklch/.test(p3o || ''), `h1 左線＝主按鈕底＝圖例 p99.9：${orange.length - bad.length}/${orange.length} 種組合相同（p3 例 ${String(p3o).slice(0, 40)}）${bad.length ? '｜' + bad.slice(0, 2).map(([k, r]) => `${k} h1 ${r.h1} btn ${r.btn} dot ${r.dot}`).join(' ｜ ') : ''}`);
}
{ // H7b 反事實
  await send('Page.navigate', { url: 'data:text/html,' + encodeURIComponent('<style>:root{--c:rgb(200 0 0)}@media all{:root{--c:oklch(not a color)}}.p{color:rgb(0 0 255)}.a{color:var(--c)}</style><div class=p><span class=a>x</span></div>') });
  await sleep(500);
  const v = await ev(`getComputedStyle(document.querySelector('.a')).color`);
  claim('H7b', v === 'rgb(0, 0, 255)', `反事實：條件內把 token 換成算不出來的 oklch(…) ⇒ computed ${v}（＝父層繼承的藍，不是地板 rgb(200,0,0)）—— 所以 @supports 那一層不能省`);
}
{ // H13
  // 兩條更新路徑分開量：① 換色域（matchMedia change 監聽）後、還沒動主題就讀；② 直接改 <html class>（MutationObserver）後讀面板＋主題鈕的字
  //   第一版只有②：負向控制 panel-click-only（拿掉 MutationObserver）全綠 —— 色票讀色階、色階不分主題，換主題面板的值本來就不變；observer 真正管的是主題鈕的字
  await load(1280, 900, false);
  let rows = 0, stale = 0, stateOk = 0, states = 0, btnOk = 0, btns = 0;
  const RD = `({ rows: [...document.querySelector('[data-hf-gamut-state]').parentElement.querySelectorAll('li')].map(li => [li.querySelector('code').textContent, getComputedStyle(li.querySelector('span')).backgroundColor]), st: document.querySelector('[data-hf-gamut-state]').textContent, mm: matchMedia('(color-gamut: p3)').matches, dark: document.documentElement.classList.contains('dark'), btn: [...document.querySelectorAll('header [data-hf-theme]')].map(b => b.textContent) })`;
  const take = r => { rows += r.rows.length; stale += r.rows.filter(([t, c]) => t !== c).length; states++; if ((r.mm ? /P3/ : /sRGB/).test(r.st)) stateOk++; };
  for (const g of ['srgb', 'p3', 'srgb']) {
    await media(g);
    take(await ev(RD));
    for (const dark of [false, true]) {
      await theme(dark);
      const r = await ev(RD); take(r);
      btns++; if (r.btn.length && r.btn.every(t => t === (dark ? '切到淺色' : '切到深色'))) btnOk++;
    }
  }
  claim('H13', rows > 0 && stale === 0 && stateOk === states && btnOk === btns, `srgb→p3→srgb，每次先讀（色域監聽）再改 <html class> 兩次（observer）：面板 ${rows} 列、字與色塊 computed 不符 ${stale}；狀態字與 matchMedia 一致 ${stateOk}/${states}；主題鈕的字跟 class 一致 ${btnOk}/${btns}`);
}
{ // H14
  await load(1280, 900, false); await media('srgb');
  const r = await ev(`(async () => { const t = document.querySelector('[role="tab"][aria-selected="true"]'); t.focus(); t.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await new Promise(r => setTimeout(r, 50));
    const sel = [...document.querySelectorAll('[role="tab"]')].filter(x => x.getAttribute('aria-selected') === 'true'); const vis = [...document.querySelectorAll('[role="tabpanel"]')].filter(p => !p.hidden && p.checkVisibility());
    return { first: t.id, sel: sel.map(x => x.id), vis: vis.map(p => p.id), ctrl: sel[0] && sel[0].getAttribute('aria-controls'), active: document.activeElement.id }; })()`);
  claim('H14', r.sel.length === 1 && r.sel[0] !== r.first && r.vis.length === 1 && r.vis[0] === r.ctrl && r.active === r.sel[0], `→ 鍵：${r.first} → ${r.sel.join(',')}；可見面板 ${r.vis.join(',')}（應為 ${r.ctrl}）；焦點 ${r.active}`);
}
// H11 H12 對比與焦點（srgb、1280）
await load(1280, 900, false); await media('srgb');
for (const dark of [true, false]) {
  await theme(dark);
  await ev(`document.activeElement && document.activeElement.blur(); 0`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(200);
  const r = await ev(`(() => {
    const g = __hf, bgS = getComputedStyle(document.body).backgroundColor, bg = g.rgba(bgS); const out = { min: 99, ex: [] };
    const chk = (name, fgS, bS) => { const f = g.rgba(fgS), b = g.rgba(bS); if (!f || !b) { out.min = 0; out.ex.push(name + ' 不是 sRGB（' + String(fgS).slice(0, 24) + '／' + String(bS).slice(0, 24) + '）'); return; } const c = g.cr(g.over(f, b), b); if (c < out.min) out.min = c; if (c < 4.5) out.ex.push(name + ' ' + c.toFixed(2)); };
    chk('正文', getComputedStyle(document.body).color, bgS);
    chk('次要字', getComputedStyle(document.querySelector('main section p:nth-of-type(2)')).color, bgS);
    chk('連結', getComputedStyle(document.querySelector('main section p a')).color, bgS);
    const btn = document.querySelector('header > div:last-child > a:last-child'); chk('按鈕字', getComputedStyle(btn).color, getComputedStyle(btn).backgroundColor);
    const ann = document.querySelector('[aria-label="公告"]'); chk('公告字', getComputedStyle(ann).color, getComputedStyle(ann).backgroundColor);
    const tab = document.querySelector('[role="tab"][aria-selected="true"]'); chk('作用中分頁', getComputedStyle(tab).color, getComputedStyle(tab).backgroundColor);
    const off = document.querySelector('[role="tab"][aria-selected="false"]'); chk('非作用分頁', getComputedStyle(off).color, bgS);
    const a = document.activeElement; const want = g.tokenVal('--hf-focus'); const oc = getComputedStyle(a).outlineColor;
    out.focus = { tag: a.tagName + '.' + a.className, oc, want, c: g.rgba(oc) ? g.cr(g.rgba(oc), bg) : 0, os: getComputedStyle(a).outlineStyle };
    return out; })()`);
  claim(`H11${dark ? 'd' : 'l'}`, r.ex.length === 0 && r.min < 99, `${dark ? '深色' : '淺色'}：最低對比 ${r.min.toFixed(2)}${r.ex.length ? '｜未達 4.5：' + r.ex.join(' ｜ ') : ''}`);
  claim(`H12${dark ? 'd' : 'l'}`, r.focus.oc === r.focus.want && r.focus.os === 'solid' && r.focus.c >= 3, `${dark ? '深色' : '淺色'}：Tab 到 ${r.focus.tag}，外框 ${r.focus.os} ${r.focus.oc}（--hf-focus ${r.focus.want}），對頁面底 ${r.focus.c.toFixed(2)}`);
}
kill();
console.log(results.join('\n'));
console.log(`\n主張 ${results.length - reds.length}/${results.length}`);
console.log(`REDS=${reds.join(',')}`);
process.exit(reds.length ? 1 : 0);
