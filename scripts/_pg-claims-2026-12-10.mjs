#!/usr/bin/env node
/* _pg-claims-2026-12-10.mjs — pixel-glove（cursor-drawn 1/2）主張
 * 用法：node scripts/_pg-claims-2026-12-10.mjs [bundle 目錄]   （預設 bundles/pixel-glove；負向控制傳 scratch 副本）
 *
 * 主張（G-233：每一條寫出量什麼）：
 *   A1  bundle 的 css／js／html 裡，`cursor:` 宣告只出現在 tokens/cursor.css（元件不寫游標）
 *   A2  :root 的四個 --pg-cursor-* token：都是 image-set(1x, 2x) ＋ 熱點兩個數 ＋ 退回關鍵字；
 *       熱點＝hotspots.json；退回關鍵字＝該角色本身（default／pointer／text／not-allowed，不是 auto）
 *   A3  JS 不寫游標值、不讀 token（沒有 `url(`、沒有 `--pg-cursor`、沒有 `.cursor`）
 *   A4  HTML 沒有 inline style
 *   I1  每張 1x：32×32、熱點像素不透明；2x：64×64 且逐點＝1x 最近鄰放大；token 裡嵌的 1x／2x 與 assets 檔案逐位元組相同
 *   I2  尖端規則：手套熱點＝x+y 最小的不透明點；手指熱點在最上面那一列不透明點範圍內；I 字／禁止熱點在外框中心 ±1
 *   I3  原站兩張（glove／hand）1x 與 capture styles.css 裡的 base64 逐位元組相同（原封不動）
 *   I4  示範頁「游標表」寫的 HOT 數字＝hotspots.json
 *   R   computed cursor（1280）：逐個元素的角色（見 ROLE 表）；以及「頁上每個可見元素的 cursor 都是四個 token 之一」
 *   O   開關：按 #toggle ⇒ html[data-cursor=system]、aria-pressed=false、localStorage；computed 變成純關鍵字（角色不變）；
 *       重新載入仍是 system；再按一次回到畫的游標
 *   F   forced-colors（模擬）：computed 是純關鍵字（角色不變）
 *   C   四色鈕字色對底 ≥ 4.5（canvas 轉 sRGB）；連結色對頁底 ≥ 4.5
 *   W   390 寬：documentElement.scrollWidth ≤ 390
 * 正向對照（G-235 動作 1）：自寫 PNG 解碼先解手套 1x：(0,0) 必須透明、(2,0) 必須不透明黑 —— 不符就整份不算
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BDIR = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/pixel-glove'));
const results = []; const ok = (id, pass, msg) => { results.push({ id, pass }); console.log(`${pass ? '✓' : '✗'} ${id}  ${msg}`); };
const md5 = b => createHash('md5').update(b).digest('hex');

/* ── PNG 解碼（8-bit RGBA／RGB，讀 IHDR color type；抄自 _lo-orig-2026-12-09 並加 alpha）── */
const png = buf => { let o = 8, w, h, ct, idat = []; while (o < buf.length) { const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8); if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ct = buf[o + 17]; } if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)); const bpp = ct === 6 ? 4 : ct === 2 ? 3 : NaN, stride = w * bpp;
  if (!bpp) throw new Error('PNG color type ' + ct + ' 不支援'); const out = Buffer.alloc(h * stride); let p = 0;
  for (let y = 0; y < h; y++) { const ft = raw[p++]; for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0; let v = raw[p++];
    if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1; else if (ft === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[y * stride + x] = v & 255; } }
  return { w, h, ct, px: (x, y) => { const i = y * stride + x * bpp; return [out[i], out[i + 1], out[i + 2], bpp === 4 ? out[i + 3] : 255]; } }; };

const HOT = JSON.parse(readFileSync(path.join(BDIR, 'assets/cursors/hotspots.json'), 'utf8'));
const NAMES = ['glove', 'hand', 'beam', 'stop'];
const ROLE = { glove: 'default', hand: 'pointer', beam: 'text', stop: 'not-allowed' };
const FILE1 = Object.fromEntries(NAMES.map(n => [n, readFileSync(path.join(BDIR, `assets/cursors/${n}.png`))]));
const FILE2 = Object.fromEntries(NAMES.map(n => [n, readFileSync(path.join(BDIR, `assets/cursors/${n}@2x.png`))]));

/* 正向對照 */
{ const g = png(FILE1.glove); const a = g.px(0, 0), b = g.px(2, 0);
  const pass = g.w === 32 && a[3] === 0 && b[3] === 255 && b[0] + b[1] + b[2] === 0;
  ok('P0', pass, `解碼器正向對照：手套 (0,0)=${a} (2,0)=${b}`); if (!pass) { console.log('❌ 解碼器壞了，整份不算'); process.exit(2); } }

/* ── 靜態 ── */
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? (f === 'assets' ? [] : walk(p)) : [p]; });
const files = walk(BDIR).filter(f => /\.(css|js|html)$/.test(f));
const stripC = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
{ const hits = files.filter(f => /(^|[;{\s])cursor\s*:/.test(stripC(readFileSync(f, 'utf8')))).map(f => path.relative(BDIR, f));
  ok('A1', hits.length === 1 && hits[0] === 'tokens/cursor.css', `寫 cursor: 的檔 = ${JSON.stringify(hits)}`); }
const CUR = readFileSync(path.join(BDIR, 'tokens/cursor.css'), 'utf8');
const rootBlock = (CUR.match(/:root\s*\{([\s\S]*?)\n\}/) || ['', ''])[1];
const tok = {};
for (const n of NAMES) {
  const role = ROLE[n];
  const m = rootBlock.match(new RegExp(`--pg-cursor-${role}:\\s*image-set\\(url\\("data:image/png;base64,([A-Za-z0-9+/=]+)"\\) 1x, url\\("data:image/png;base64,([A-Za-z0-9+/=]+)"\\) 2x\\)\\s*(-?\\d+)\\s+(-?\\d+)\\s*,\\s*([a-z-]+);`));
  tok[n] = m && { b1: Buffer.from(m[1], 'base64'), b2: Buffer.from(m[2], 'base64'), hx: +m[3], hy: +m[4], kw: m[5] };
  ok(`A2-${n}`, !!m && m[3] == HOT[n].hotspot[0] && m[4] == HOT[n].hotspot[1] && m[5] === role,
    m ? `--pg-cursor-${role}: 熱點 ${m[3]} ${m[4]}（json ${HOT[n].hotspot.join(' ')}）退回 ${m[5]}（應為 ${role}）` : `--pg-cursor-${role} 不是「image-set(1x,2x) 熱點 , 關鍵字」`);
}
{ const js = stripC(readFileSync(path.join(BDIR, 'components/components.bundle.js'), 'utf8'));
  // 第一版寫 /\.cursor\b/ ⇒ 把 dataset.cursor（寫 data 屬性，正是設計）也算進去 —— 預期寫錯；改成只抓 style.cursor／setProperty('cursor'
  ok('A3', !/url\(|--pg-cursor|style\.cursor|setProperty\(\s*['"]cursor/.test(js), 'JS 不寫游標值、不讀游標 token（dataset.cursor 是 data 屬性，允許）'); }
{ const html = readFileSync(path.join(BDIR, 'examples/ui-kit.html'), 'utf8');
  ok('A4', !/\sstyle=/.test(html), `HTML inline style ${(html.match(/\sstyle=/g) || []).length} 處`);
  const sheet = [...html.matchAll(/pg-sheet__pic--(\w+)[\s\S]*?<dt>HOT <\/dt><dd>(-?\d+) (-?\d+)<\/dd>/g)].map(m => [m[1], +m[2], +m[3]]);
  ok('I4', sheet.length === 4 && sheet.every(([n, x, y]) => HOT[n] && HOT[n].hotspot[0] === x && HOT[n].hotspot[1] === y), `游標表 HOT ${JSON.stringify(sheet)}`); }

for (const n of NAMES) {
  const a = png(FILE1[n]), b = png(FILE2[n]); const [hx, hy] = HOT[n].hotspot;
  let nn = b.w === 64 && b.h === 64; if (nn) for (let y = 0; y < 64 && nn; y++) for (let x = 0; x < 64; x++) { if (b.px(x, y).join() !== a.px(x >> 1, y >> 1).join()) { nn = false; break; } }
  const t = tok[n]; const same = !!t && md5(t.b1) === md5(FILE1[n]) && md5(t.b2) === md5(FILE2[n]);
  ok(`I1-${n}`, a.w === 32 && a.h === 32 && a.px(hx, hy)[3] === 255 && nn && same, `1x ${a.w}×${a.h} 熱點 α=${a.px(hx, hy)[3]}｜2x ${b.w}×${b.h} 最近鄰=${nn}｜token 內嵌＝檔案 ${same}`);
  const op = []; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (a.px(x, y)[3] === 255) op.push([x, y]);
  let tip;
  if (n === 'glove') { const best = op.reduce((m, p) => (p[0] + p[1] < m[0] + m[1] || (p[0] + p[1] === m[0] + m[1] && p[1] < m[1])) ? p : m); tip = best[0] === hx && best[1] === hy; }
  else if (n === 'hand') { const top = Math.min(...op.map(p => p[1])); const xs = op.filter(p => p[1] === top).map(p => p[0]); tip = hy === top && hx >= Math.min(...xs) && hx <= Math.max(...xs); }
  else { const xs = op.map(p => p[0]), ys = op.map(p => p[1]); const cx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, cy = (Math.min(...ys) + Math.max(...ys) + 1) / 2; tip = Math.abs(hx - cx) <= 1 && Math.abs(hy - cy) <= 1; }
  ok(`I2-${n}`, tip, `熱點 ${hx} ${hy} 符合尖端規則`);
}
{ const css = readFileSync(path.join(ROOT, 'captures/nes-cursor/styles.css'), 'utf8');
  const g = css.match(/\}html\{cursor:url\(data:image\/png;base64,([A-Za-z0-9+/=]+)\)/), h = css.match(/\}a,button\{cursor:url\(data:image\/png;base64,([A-Za-z0-9+/=]+)\)/);
  ok('I3', !!g && !!h && md5(Buffer.from(g[1], 'base64')) === md5(FILE1.glove) && md5(Buffer.from(h[1], 'base64')) === md5(FILE1.hand), '手套／手指 1x ＝ 原站 nes.min.css 的 base64（逐位元組）'); }

/* ── 瀏覽器 ── */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9580 + Math.floor(Math.random() * 120);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-pg-'));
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
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('evaluate 例外：' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
const URL0 = pathToFileURL(path.join(BDIR, 'examples/ui-kit.html')).href;
const load = async (w = 1280) => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 }); await send('Page.navigate', { url: URL0 }); await sleep(1500); await ev('document.fonts.ready.then(() => true)'); };

// 指紋：四張 1x 的 base64 中段（兩張原站圖開頭相同，取 80～140）
const FP = Object.fromEntries(NAMES.map(n => [n, FILE1[n].toString('base64').slice(80, 140)]));
const KIND = `const FP = ${JSON.stringify(FP)};
  const kind = c => { for (const [n, f] of Object.entries(FP)) if (c.includes(f)) { const m = c.match(/\\)\\s*(-?\\d+)\\s+(-?\\d+)\\s*,\\s*([a-z-]+)\\s*$/); return n + (m ? '@' + m[1] + ' ' + m[2] + '→' + m[3] : '@?'); } return c; };`;
const EXP = { glove: `glove@${HOT.glove.hotspot.join(' ')}→default`, hand: `hand@${HOT.hand.hotspot.join(' ')}→pointer`, beam: `beam@${HOT.beam.hotspot.join(' ')}→text`, stop: `stop@${HOT.stop.hotspot.join(' ')}→not-allowed` };
// 角色表：選擇器 ⇒ 預期的圖
const ROLES = [
  ['html', 'glove'], ['body', 'glove'], ['main', 'glove'], ['.pg-box', 'glove'], ['.pg-sheet__pic img', 'glove'], ['.pg-sheet__pic', 'beam'],   // 圖框 div 被 img 整個蓋住、在 li 裡 ⇒ 繼承 I 字；看得到的是 img（手套）
  ['#p-lede', 'beam'], ['h1', 'beam'], ['#set h2', 'beam'], ['.pg-table td', 'beam'], ['.pg-table th', 'beam'], ['label[for=name]', 'beam'], ['.pg-choices legend', 'beam'], ['.pg-box__title', 'beam'], ['#p-dark', 'beam'], ['.pg-sheet dd', 'beam'], ['.pg-foot p', 'beam'],
  ['#name', 'beam'], ['#note', 'beam'],
  ['#btn-normal', 'hand'], ['#btn-primary', 'hand'], ['#toggle', 'hand'], ['#btn-link', 'hand'], ['.pg-head nav a', 'hand'], ['.pg-head__name a', 'hand'], ['#pick', 'hand'], ['#lab-yes', 'hand'], ['#lab-yes input', 'hand'], ['#lab-check', 'hand'], ['#a-dark', 'hand'],
  ['#btn-disabled', 'stop'], ['#locked', 'stop'], ['#lab-off', 'stop'], ['#lab-off input', 'stop'],
];
const QROLE = `(() => { ${KIND}
  const out = {}; for (const [sel] of ${JSON.stringify(ROLES)}) { const e = document.querySelector(sel); out[sel] = e ? kind(getComputedStyle(e).cursor) : 'MISSING'; }
  const all = {}; for (const e of [document.documentElement, ...document.querySelectorAll('body, body *')]) { if (e !== document.documentElement && !e.checkVisibility()) continue; if (/^(SCRIPT|STYLE|BR)$/.test(e.tagName)) continue; const k = kind(getComputedStyle(e).cursor); all[k] = (all[k] || 0) + 1; }
  return { out, all }; })()`;

await load();
{ const { out, all } = await ev(QROLE);
  ok('R0', out.html === EXP.glove, `正向對照：html = ${out.html}`);
  const bad = ROLES.filter(([s, n]) => out[s] !== EXP[n]).map(([s, n]) => `${s}=${out[s]}（應 ${n}）`);
  ok('R1', bad.length === 0, bad.length ? `角色錯 ${bad.length}/${ROLES.length}：${bad.join('；')}` : `角色 ${ROLES.length}/${ROLES.length} 對`);
  const stray = Object.keys(all).filter(k => !Object.values(EXP).includes(k));
  ok('R2', stray.length === 0, `頁上可見元素的游標種類：${JSON.stringify(all)}`);
  // O：開關
  await ev(`document.querySelector('#toggle').click(), true`);
  const s1 = await ev(`(() => ({ attr: document.documentElement.dataset.cursor, pressed: document.querySelector('#toggle').getAttribute('aria-pressed'), store: localStorage.getItem('pg-cursor') }))()`);
  const r1 = (await ev(QROLE)).out;
  const kw = ([s, n]) => r1[s] === ROLE[n];
  const bad1 = ROLES.filter(x => !kw(x)).map(([s, n]) => `${s}=${r1[s].slice(0, 40)}（應 ${ROLE[n]}）`);
  ok('O1', s1.attr === 'system' && s1.pressed === 'false' && s1.store === 'system', `關掉後 ${JSON.stringify(s1)}`);
  ok('O2', bad1.length === 0, bad1.length ? `關掉後不是純關鍵字 ${bad1.length}：${bad1.slice(0, 4).join('；')}` : `關掉後 ${ROLES.length} 個全是同角色的系統關鍵字`);
  await send('Page.reload'); await sleep(1500);
  const s2 = await ev(`(() => ({ attr: document.documentElement.dataset.cursor, pressed: document.querySelector('#toggle').getAttribute('aria-pressed'), html: getComputedStyle(document.documentElement).cursor }))()`);
  ok('O3', s2.attr === 'system' && s2.pressed === 'false' && s2.html === 'default', `重新載入 ${JSON.stringify(s2)}`);
  await ev(`document.querySelector('#toggle').click(), true`);
  const r3 = (await ev(QROLE)).out; const s3 = await ev(`[document.documentElement.dataset.cursor ?? null, localStorage.getItem('pg-cursor')]`);
  ok('O4', s3[0] === null && s3[1] === null && r3['#p-lede'] === EXP.beam && r3['#btn-normal'] === EXP.hand, `再按一次 ${JSON.stringify(s3)} p=${r3['#p-lede'].slice(0, 20)} btn=${r3['#btn-normal'].slice(0, 20)}`);
}
// F：forced-colors（KNOWN-ISSUES 12-07 WATCH：第一次 navigate 前設的模擬不可信 ⇒ 已載入過一次，再設、再載）
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
await load();
{ const fc = await ev(`matchMedia('(forced-colors: active)').matches`);
  const r = (await ev(QROLE)).out; const bad = ROLES.filter(([s, n]) => r[s] !== ROLE[n]).map(([s, n]) => `${s}=${r[s].slice(0, 30)}`);
  ok('F1', fc && bad.length === 0, `forced-colors=${fc}；${bad.length ? '不是純關鍵字：' + bad.slice(0, 4).join('；') : `${ROLES.length} 個全是系統關鍵字`}`); }
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'none' }] });
await load();
// C：對比（canvas 轉 sRGB，G-39）
{ const r = await ev(`(() => { const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const srgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const L = ([r, g, b]) => [r, g, b].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    const cr = (a, b) => { const x = L(srgb(a)), y = L(srgb(b)); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const out = {}; for (const s of ['#btn-primary', '.pg-btn--success', '.pg-btn--warning', '.pg-btn--error', '#btn-normal']) { const c = getComputedStyle(document.querySelector(s)); out[s] = { fg: c.color, bg: c.backgroundColor, cr: +cr(c.color, c.backgroundColor).toFixed(2) }; }
    const a = document.querySelector('#btn-link').closest('main').querySelector('.pg-head nav a') || document.querySelector('.pg-head nav a');
    out.link = { fg: getComputedStyle(a).color, cr: +cr(getComputedStyle(a).color, getComputedStyle(document.body).backgroundColor).toFixed(2) };
    return out; })()`);
  const bad = Object.entries(r).filter(([, v]) => !(v.cr >= 4.5) || /rgba\(.*,\s*0?\.\d+\)$/.test(v.fg));
  ok('C1', bad.length === 0, Object.entries(r).map(([k, v]) => `${k} ${v.cr}`).join('、')); }
await load(390);
{ const w = await ev(`[document.documentElement.scrollWidth, innerWidth]`); ok('W1', w[0] <= 390, `390 寬 scrollWidth=${w[0]}（innerWidth ${w[1]}）`); }

kill();
const fail = results.filter(r => !r.pass);
console.log(`\n${results.length - fail.length}/${results.length} 過${fail.length ? '；紅：' + fail.map(r => r.id).join(' ') : ''}`);
process.exitCode = fail.length ? 1 : 0;
