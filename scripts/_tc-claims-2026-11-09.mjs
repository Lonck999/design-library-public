#!/usr/bin/env node
/* _tc-claims-2026-11-09.mjs — tail-cast 的主張驗證（量 examples/ui-kit.html，DPR 2）
 *
 *  ① 每個有尖角的浮層：影子在父層 filter（drop-shadow），box-shadow 為 none
 *  ② 🔴 影子包住尖角：尖角外圍一圈（盒子外）在「有 filter」與「filter: none」截圖差 ≥ 40 px；
 *     換成同參數 box-shadow 時同一區差 ≤ 1/4（box-shadow 只沿盒子）
 *  ③ 尖角的 computed fill ＝ 浮層底色、stroke ＝ 浮層邊框色（四方位＋tint 組）
 *  ④ 尖角位置：上下方位 16×8、與盒子重疊 1px（＝邊框寬）；左右方位 8×16；對齊時距角 ＝ 圓角
 *  ⑤ 🔴 尖角底下的盒子邊框被蓋掉：尖角正中下方那一列（盒子邊框列）像素＝浮層底色，不是邊框色（截圖）
 *  ⑥ tint 組：換 --tc-pop-bg／--tc-pop-border 後，尖角畫面主色跟著換（截圖）
 *  ⑦ 巢狀：內層 filter: none、外層 drop-shadow
 *  ⑧ 紅線：沒有任何規則在 .tc-pop* 上寫 box-shadow；尖角 svg／path 無 fill／stroke／style 屬性
 *  ⑨ 文字對比：menu item、note、連結、action（含選中）≥ 4.5（disabled 除外）
 *  ⑩ forced-colors：尖角區畫面色與非 forced 時不同（截圖；G-206 computed 不可信）
 *  ⑪ reduced-motion：data-anim 浮層 transition 為 0s、無位移
 *
 * 用法：node scripts/_tc-claims-2026-11-09.mjs   （BUNDLE_DIR=… 量副本）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = process.env.BUNDLE_DIR || path.join(ROOT, 'bundles', 'tail-cast');
const KIT = 'file://' + path.join(BUNDLE, 'examples', 'ui-kit.html');
if (!existsSync(path.join(BUNDLE, 'examples', 'ui-kit.html'))) { console.error('找不到 ui-kit.html'); process.exit(2); }

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9200 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-tcclaims-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--hide-scrollbars', '--window-size=1280,900'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function wsUrl() { for (let i = 0; i < 100; i++) { try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; } catch { await new Promise(r => setTimeout(r, 250)); } } throw new Error('Chrome 沒起來'); }
const sock = await new Promise(async (res, rej) => { const s = new WebSocket(await wsUrl()); s.onopen = () => res(s); s.onerror = () => rej(new Error('ws fail')); });
let id = 0; const pending = new Map();
sock.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise((res) => { const myId = ++id; pending.set(myId, res); sock.send(JSON.stringify({ id: myId, method, params, ...(sessionId ? { sessionId } : {}) })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: SID } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, SID);
await S('Page.enable'); await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };

const LIB = `
  window.__lum = (c) => { const m = c.match(/[0-9.]+/g).map(Number); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  window.__cr = (a, b) => { const x = __lum(a), y = __lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  window.__bg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; const a = c.match(/[0-9.]+/g); if (a && (a.length < 4 || +a[3] > .9)) return c; } return 'rgb(255, 255, 255)'; };
  window.__rgb = (c) => { const d = document.createElement('i'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; };
  if (!document.getElementById('__notrans')) { const st = document.createElement('style'); st.id = '__notrans'; st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.append(st); }
  true`;
const load = async (features = []) => {
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, ...features] });
  await S('Page.navigate', { url: KIT });
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 150)); if (await ev('document.readyState === "complete" && document.fonts.status === "loaded"')) break; }
  await ev(LIB);
};

const results = [];
const claim = (n, ok, detail) => { results.push({ n, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${n}  ${detail}`); };

/* 截圖區域 → 像素陣列（DPR 2，回傳 RGBA 的 base64 由頁面解）*/
const grab = async (r) => {
  const png = (await S('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: 1 }, captureBeyondViewport: true })).result.data;
  return ev(`new Promise(res => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); res({ w: cv.width, h: cv.height, d: Array.from(g.getImageData(0, 0, cv.width, cv.height).data) }); }; im.src = 'data:image/png;base64,${png}'; })`);
};
const diff = (a, b, mask) => { let n = 0; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { if (mask && !mask(x, y)) continue; const i = (y * a.w + x) * 4; if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 6) n++; } return n; };
const px = (a, x, y) => { const i = (y * a.w + x) * 4; return `rgb(${a.d[i]}, ${a.d[i + 1]}, ${a.d[i + 2]})`; };
const geo = async (sel) => ev(`(() => { const p = document.querySelector(${JSON.stringify(sel)}); p.scrollIntoView({ block: 'center' }); const t = p.querySelector(':scope > .tc-pop__tip'); const pb = p.getBoundingClientRect(), tb = t ? t.getBoundingClientRect() : null;
  const A = r => r && ({ x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height });
  return { pop: A(pb), tip: A(tb), place: p.dataset.place, bg: getComputedStyle(p).backgroundColor, border: getComputedStyle(p).borderTopColor }; })()`);

await load();

/* ① */
{
  const r = await ev(`[...document.querySelectorAll('.tc-pop--tip')].map(p => ({ id: p.id, f: getComputedStyle(p).filter, bs: getComputedStyle(p).boxShadow, nested: !!p.parentElement.closest('.tc-pop') }))`);
  const top = r.filter(x => !x.nested);
  const bad = top.filter(x => !/drop-shadow/.test(x.f) || x.bs !== 'none');
  claim('① 影子在父層 filter: drop-shadow，box-shadow none', top.length >= 8 && bad.length === 0, `頂層有尖角浮層 ${top.length} 個；不符 ${bad.length}${bad.length ? '：' + bad.slice(0, 2).map(b => b.id + ' ' + b.f + ' / ' + b.bs).join(' | ') : ''}`);
}

/* ② 影子包住尖角
   第一版量「尖角外圍一圈」：bottom 方位＋深影子時 box-shadow 的模糊也會漫進那一區（637 vs 561，無鑑別力）。
   改量「尖角頂點正外側」：top 方位（尖角朝下、影子也往下偏），預設影子 0 1px 4px ⇒ box-shadow 最遠到盒底 +5px，
   而頂點在盒底 +7px ⇒ 頂點外那 5px 只有「沿輪廓走的影子」到得了。量暗度總和（底色 − 像素）。 */
{
  const sel = '#p-top';
  // 觸發按鈕就在頂點下方（深色），先藏起來，否則量到的是按鈕不是影子（第二版踩到）
  await ev(`document.querySelector('${sel}').parentElement.querySelector('.tc-action').style.visibility = 'hidden'; true`);
  const g = await geo(sel);
  const cx = g.tip.x + g.tip.w / 2, apex = g.tip.y + g.tip.h;
  const r = { x: cx - 6, y: apex + 0.5, width: 12, height: 4 };
  const dark = (a) => { let s = 0; for (let i = 0; i < a.d.length; i += 4) s += Math.max(0, 248 - (a.d[i] + a.d[i + 1] + a.d[i + 2]) / 3); return Math.round(s); };
  const on = dark(await grab(r));
  await ev(`document.querySelector('${sel}').style.filter = 'none'; true`);
  const off = dark(await grab(r));
  await ev(`(() => { const p = document.querySelector('${sel}'); const cs = getComputedStyle(p); p.style.boxShadow = [cs.getPropertyValue('--tc-shadow-x'), cs.getPropertyValue('--tc-shadow-y'), cs.getPropertyValue('--tc-shadow-blur'), cs.getPropertyValue('--tc-shadow-color')].join(' '); return true; })()`);
  const bs = dark(await grab(r));
  await ev(`document.querySelector('${sel}').style.boxShadow = ''; document.querySelector('${sel}').style.filter = ''; document.querySelector('${sel}').parentElement.querySelector('.tc-action').style.visibility = ''; true`);
  claim('② 🔴 影子包住尖角：頂點外側只有 drop-shadow 畫得到（截圖暗度）', on >= 200 && on >= (bs + 1) * 4 && off <= on / 10, `頂點外 12×4 區暗度：drop-shadow ${on}；filter none ${off}；同參數 box-shadow ${bs}`);
}

/* ③ 尖角 fill／stroke ＝ 浮層 token */
{
  const r = await ev(`[...document.querySelectorAll('.tc-pop--tip')].map(p => { const s = p.querySelector(':scope > .tc-pop__tip .tc-pop__tip-shape'); const cs = getComputedStyle(p), ts = getComputedStyle(s); return { id: p.id, fill: ts.fill, stroke: ts.stroke, sw: parseFloat(ts.strokeWidth), bg: cs.backgroundColor, bc: cs.borderTopColor, bw: parseFloat(cs.borderTopWidth) }; })`);
  const bad = r.filter(x => x.fill !== x.bg || x.stroke !== x.bc || x.sw !== x.bw);
  claim('③ 尖角 fill＝浮層底、stroke＝浮層邊框、線寬＝邊框寬', r.length >= 10 && bad.length === 0, `${r.length} 個尖角；不符 ${bad.length}${bad.length ? '：' + bad.slice(0, 2).map(b => `${b.id} fill ${b.fill}/${b.bg} stroke ${b.stroke}/${b.bc}`).join(' | ') : ''}`);
}

/* ④ 尖角幾何 */
{
  const r = await ev(`(() => { const out = []; for (const p of document.querySelectorAll('.tc-pop--tip')) { const t = p.querySelector(':scope > .tc-pop__tip'); const a = p.getBoundingClientRect(), b = t.getBoundingClientRect(); const pcs = getComputedStyle(p); const TW = parseFloat(pcs.getPropertyValue('--tc-tip-w')), TH = parseFloat(pcs.getPropertyValue('--tc-tip-h')); const pl = p.dataset.place, al = p.dataset.align || 'center';
    let ok = true, why = '';
    if (pl === 'bottom' || pl === 'top') { ok = Math.abs(b.width - TW) < .5 && Math.abs(b.height - TH) < .5; why = b.width + 'x' + b.height;
      const ov = pl === 'bottom' ? (b.bottom - a.top) : (a.bottom - b.top); if (Math.abs(ov - 1) > .5) { ok = false; why += ' 重疊 ' + ov; }
      if (al === 'center' && Math.abs((b.left + b.right) / 2 - (a.left + a.right) / 2) > .5) { ok = false; why += ' 未置中'; }
      if (al === 'start' && Math.abs(b.left - a.left - 1 - 8) > .6) { ok = false; why += ' start 距 ' + (b.left - a.left); }
      if (al === 'end' && Math.abs(a.right - 1 - b.right - 8) > .6) { ok = false; why += ' end 距 ' + (a.right - b.right); } }
    else { ok = Math.abs(b.width - TH) < .5 && Math.abs(b.height - TW) < .5; why = b.width + 'x' + b.height;
      const ov = pl === 'end' ? (b.right - a.left) : (a.right - b.left); if (Math.abs(ov - 1) > .5) { ok = false; why += ' 重疊 ' + ov; } }
    out.push({ id: p.id, pl, al, ok, why }); } return out; })()`);
  const bad = r.filter(x => !x.ok);
  claim('④ 尖角＝--tc-tip-w×h（預設 16×8，左右方位轉置）、與盒子重疊 1px、置中或距角＝圓角', r.length >= 10 && bad.length === 0, `${r.length} 個；不符 ${bad.length}${bad.length ? '：' + bad.slice(0, 3).map(b => `${b.id}(${b.pl}/${b.al}) ${b.why}`).join(' | ') : ''}`);
}

/* ⑤ 尖角底下邊框被蓋掉（截圖）*/
{
  const ids = ['#p-bottom', '#p-top', '#t-2'];
  const bad = []; const seen = [];
  for (const sel of ids) {
    const g = await geo(sel);
    const cx = g.tip.x + g.tip.w / 2;
    // 盒子邊框列：bottom ⇒ pop.y 那 1px；top ⇒ pop.y+pop.h-1
    const by = g.place === 'bottom' ? g.pop.y : g.pop.y + g.pop.h - 1;
    const strip = await grab({ x: cx - 4, y: by, width: 8, height: 1 });
    const mid = px(strip, 8, 1);
    const ref = await grab({ x: g.pop.x + g.pop.w * 0.2, y: by, width: 2, height: 1 }); // 同一列、遠離尖角處＝邊框色
    const borderPx = px(ref, 1, 1);
    seen.push(`${sel} 尖角下 ${mid} vs 邊框 ${borderPx}`);
    if (mid === borderPx || __near(mid, borderPx)) bad.push(sel);
  }
  function __near(a, b) { const x = a.match(/\d+/g).map(Number), y = b.match(/\d+/g).map(Number); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) < 12; }
  claim('⑤ 🔴 尖角正下方的盒子邊框被蓋掉（截圖）', bad.length === 0, seen.join('；'));
}

/* ⑥ tint 組：尖角畫面色跟 token 走 */
{
  const g = await geo('#t-1');
  const want = await ev(`__rgb('#FFF6E5')`), wantB = await ev(`__rgb('#B26B00')`);
  const r = await grab({ x: g.tip.x, y: g.tip.y, width: g.tip.w, height: g.tip.h });
  const h = {}; for (let i = 0; i < r.d.length; i += 4) { const k = `rgb(${r.d[i]}, ${r.d[i + 1]}, ${r.d[i + 2]})`; h[k] = (h[k] || 0) + 1; }
  const top = Object.entries(h).sort((a, b) => b[1] - a[1]).map(e => e[0]);
  const hasBorderish = top.slice(0, 12).some(c => { const m = c.match(/\d+/g).map(Number); return m[0] > 140 && m[1] > 70 && m[1] < 140 && m[2] < 60; });
  claim('⑥ 換 --tc-pop-bg／--tc-pop-border，尖角畫面跟著換（截圖）', top.includes(want) && hasBorderish && g.bg === want, `尖角前 4 色 ${top.slice(0, 4).join(' / ')}；含 ${want}=${top.includes(want)}；含邊框系橘褐=${hasBorderish}（${wantB}）`);
}

/* ⑦ 巢狀 */
{
  const r = await ev(`({ o: getComputedStyle(document.querySelector('#n-outer')).filter, i: getComputedStyle(document.querySelector('#n-inner')).filter })`);
  claim('⑦ 巢狀浮層：外層 drop-shadow、內層 none', /drop-shadow/.test(r.o) && r.i === 'none', `外 ${r.o.slice(0, 50)}；內 ${r.i}`);
}

/* ⑧ 紅線 */
{
  const r = await ev(`(() => { const bad = []; let rules = 0, blocked = 0;
    const walk = (list) => { for (const r of list) { if (r.cssRules) walk(r.cssRules); if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } } if (!r.style) continue; rules++;
      const sel = String(r.selectorText || ''); const href = (r.parentStyleSheet && r.parentStyleSheet.href) || 'inline';
      if (href === 'inline') continue;
      if (/tc-pop/.test(sel) && r.style.getPropertyValue('box-shadow')) bad.push(sel + ' { box-shadow }');
      if (/tc-pop__tip(?!-shape)/.test(sel) && (r.style.getPropertyValue('fill') || r.style.getPropertyValue('stroke'))) bad.push(sel + ' 尖角外層上色'); } };
    for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { blocked++; } }
    const attrs = [...document.querySelectorAll('.tc-pop__tip, .tc-pop__tip *')].filter(e => e.hasAttribute('fill') || e.hasAttribute('stroke') || e.hasAttribute('style')).length;
    return { rules, blocked, bad, attrs }; })()`);
  claim('⑧ 紅線：.tc-pop* 無 box-shadow 規則、尖角無顏色屬性／style', r.rules >= 60 && r.blocked === 0 && r.bad.length === 0 && r.attrs === 0, `走訪 ${r.rules} 條（blocked ${r.blocked}）；違規 ${r.bad.length}${r.bad.length ? '：' + r.bad.slice(0, 3).join(' | ') : ''}；屬性 ${r.attrs}`);
}

/* ⑨ 文字對比 */
{
  const r = await ev(`(() => { const sels = ['.tc-menu__item:not([aria-disabled]) span', '.tc-pop__body p', '.tc-pop__body h3', '.tc-link', '.tc-action[aria-expanded="true"]', '.tc-action[aria-expanded="false"]', '.tc-anchor > figcaption', '.kit-p'];
    const out = []; for (const s of sels) for (const e of document.querySelectorAll(s)) { const c = getComputedStyle(e).color; const b = __bg(e); out.push({ s, cr: +__cr(c, b).toFixed(2), c, b }); } return out; })()`);
  const low = r.filter(x => x.cr < 4.5);
  const min = r.reduce((m, x) => Math.min(m, x.cr), 99);
  claim('⑨ 文字對比 ≥ 4.5（disabled 除外）', r.length >= 20 && low.length === 0, `量 ${r.length} 處，最低 ${min}${low.length ? '；不足：' + low.slice(0, 3).map(l => `${l.s} ${l.cr} (${l.c} on ${l.b})`).join(' | ') : ''}`);
}

/* ⑩ forced-colors：尖角畫面色改變（截圖）*/
{
  const g0 = await geo('#t-1');
  const a = await grab({ x: g0.tip.x, y: g0.tip.y, width: g0.tip.w, height: g0.tip.h });
  await load([{ name: 'forced-colors', value: 'active' }]);
  const g1 = await geo('#t-1');
  const b = await grab({ x: g1.tip.x, y: g1.tip.y, width: g1.tip.w, height: g1.tip.h });
  const d = diff(a, b);
  const fb = await grab({ x: g1.pop.x + 20, y: g1.pop.y + 6, width: 4, height: 4 });
  const popBg = px(fb, 2, 2);
  const tipMid = px(b, Math.round(b.w / 2), b.h - 4);   // bottom 方位翻轉後底邊在下：取底邊上方 2px（css）—— 頂點那點是 stroke，第一版取錯
  const tipMid0 = px(a, Math.round(a.w / 2), a.h - 4);
  // 🔴 第二版：只比「尖角內部那一點」forced 前後 —— 第一版比整個 16×8 區，周圍的舞台底色在 forced 下本來就會變，
  //    植入 forced-color-adjust: none 仍差 >40 px（負向控制 fcadjust 假綠，植入全綠第②種：斷言無鑑別力）
  claim('⑩ forced-colors：尖角內部改畫系統色、與盒子同色、且與非 forced 時不同（截圖）', tipMid !== tipMid0 && popBg === tipMid, `尖角內部 非forced ${tipMid0} → forced ${tipMid}；forced 下盒子底 ${popBg}（整區差 ${d} px，僅供參考）`);
  await load();
}

/* ⑪ reduced-motion
   第一版一般模式讀到 transform none：data-anim 剛加上去 transition 才開始，讀到的是起點。
   改成：先讀 transition-duration（CSS 給的），再 inline 關 transition 讀「終點」transform。 */
{
  const probe = `(() => { const p = document.querySelector('#p-bottom'); p.setAttribute('data-anim', ''); const tr = getComputedStyle(p).transitionDuration; p.style.transition = 'none'; const tf = getComputedStyle(p).transform; return { tr, tf }; })()`;
  await load([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await ev(`document.getElementById('__notrans').remove(); true`);
  const r = await ev(probe);
  await load();
  await ev(`document.getElementById('__notrans').remove(); true`);
  const n = await ev(probe);
  claim('⑪ reduced-motion：開合無 transition、無位移（對照：一般模式有）', /^0s(, 0s)*$/.test(r.tr) && r.tf === 'none' && n.tf !== 'none' && !/^0s(, 0s)*$/.test(n.tr), `reduce：${r.tr} / ${r.tf}；一般：${n.tr} / ${n.tf}`);
  await load();
}

const pass = results.filter(r => r.ok).length;
console.log(`\n${pass}/${results.length}`);
// 機器可讀（負向控制用；ASCII 序號，避免 sed 對 ①～⑪ 逐位元組切壞）
console.log('REDS=,' + results.map((r, i) => r.ok ? null : (i + 1) + ',').filter(Boolean).join(''));
kill(); process.exit(pass === results.length ? 0 : 1);
