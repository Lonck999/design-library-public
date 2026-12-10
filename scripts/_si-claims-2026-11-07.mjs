#!/usr/bin/env node
/* _si-claims-2026-11-07.mjs — stroke-ink 主張腳本（bundles/stroke-ink/examples/ui-kit.html，真 Chrome）
 *
 *   ① 圖示色＝字色：每個可見 .si-icon 的 computed stroke ＝ 它自己的 computed color（light／dark 各一輪）
 *   ② CSS 壓過屬性：<svg stroke-width="2"> 在 --si-stroke:1 的祖先下 computed 為 1px；--si-stroke:3 為 3px
 *   ③ clamp：--si-stroke:5 → 3px、0.1 → 0.5px（原站 customizer 範圍 0.5–3）
 *   ④ 尺寸旋鈕：--si-icon-px:48 → 48×48；size 16／20／24／32／48 修飾類各自對得上
 *   ⑤ 固定線寬：sizes-fixed 五顆的「螢幕線寬」(sw × 寬 ÷ 24) 全等於 2；sizes-scaling 五顆隨尺寸變（16→1.333、48→4）
 *   ⑥ 固定線寬的 calc 寫法與 vector-effect: non-scaling-stroke 截圖逐像素比較（48px、DPR 2）
 *   ⑦ 紅線 1：bundle 所有樣式表裡，沒有任何規則對 .si-icon（或其子孫）指定非 currentColor 的 stroke；kit 的 <svg> 沒有 inline style
 *   ⑧ CSS 載不到時的退路：拿掉 <link> 後 svg 仍是 fill none、stroke＝字色、24×24（屬性接手，不變黑塊）
 *   ⑨ forced-colors：圖示 stroke 仍＝computed color（系統色），且不是 none
 *   ⑩ hover 只改 color：特色卡 hover 後圖示 stroke 變 brand-1，而卡片樣式裡沒有任何 stroke 宣告
 *   ⑪ 非文字對比（WCAG 1.4.11）：每個可見圖示的 stroke 對它實際底色 ≥3:1，兩個主題
 *   ⑫ 文字對比：brand 按鈕白字對底 ≥4.5（偏離原站 3.03 的那一處）
 *   ⑬ customizer：改 range／checkbox／color → 卡片上的 --si-* 改了、預覽圖示 computed 跟著變，而 <svg> 屬性一個都沒變
 *   ⑭ 行內圖示不拆基線：句子裡圖示前後的文字 rect 底緣相同（±0.5px）
 *
 * 用法：node scripts/_si-claims-2026-11-07.mjs
 *       BUNDLE_DIR=/tmp/x node scripts/_si-claims-2026-11-07.mjs     # 驗副本（負向控制用）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = process.env.BUNDLE_DIR || path.join(ROOT, 'bundles', 'stroke-ink');
const KIT = 'file://' + path.join(BUNDLE, 'examples', 'ui-kit.html');
if (!existsSync(path.join(BUNDLE, 'examples', 'ui-kit.html'))) { console.error('找不到 ui-kit.html'); process.exit(2); }

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'siclaims-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--hide-scrollbars', '--window-size=1280,900'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function wsUrl() { for (let i = 0; i < 100; i++) { try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; } catch { await new Promise(r => setTimeout(r, 250)); } } throw new Error('Chrome 沒起來'); }
const sock = await new Promise(async (res, rej) => { const s = new WebSocket(await wsUrl()); s.onopen = () => res(s); s.onerror = () => rej(new Error('ws fail')); });
let id = 0; const pending = new Map();
sock.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise((res) => { const myId = ++id; pending.set(myId, res); sock.send(JSON.stringify({ id: myId, method, params, ...(sessionId ? { sessionId } : {}) })); });

const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: SID } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, SID);
await S('Page.enable'); await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });
const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
const load = async (scheme, extra = []) => {
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, ...extra] });
  await S('Page.navigate', { url: KIT });
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 150)); if (await ev('document.readyState === "complete" && document.fonts.status === "loaded"')) break; }
};

const results = [];
const claim = (n, ok, detail) => { results.push({ n, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${n}  ${detail}`); };

/* 共用的頁內工具 */
const LIB = `
  window.__lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  window.__cr = (a, b) => { const x = __lum(a), y = __lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  window.__bg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; const a = c.match(/[\\d.]+/g); if (a && (a.length < 4 || +a[3] > .9)) return c; } return getComputedStyle(document.documentElement).backgroundColor; };
  window.__vis = () => [...document.querySelectorAll('svg.si-icon')].filter(s => { const r = s.getBoundingClientRect(); return r.width > 0 && getComputedStyle(s).visibility !== 'hidden'; });
  window.__shape = (s) => s.querySelector('path,circle,line,rect,polyline,polygon');
  window.__num = (v) => parseFloat(String(v).replace(/[^0-9.]/g, ''));   /* 不用 \\d：這段在 template literal 裡，\\d 會被吃成 d */   /* Chrome 對 var()/clamp() 的 stroke-width 回 "calc(2px)" */
  /* 🔴 量測期間關掉 transition：.si-icon 有 transition: stroke-width .25s，改變數後同步讀到的是動畫中間值（實測 2.0503px）*/
  if (!document.getElementById('__notrans')) { const st = document.createElement('style'); st.id = '__notrans'; st.textContent = '*,*::before,*::after{transition:none!important}'; document.head.append(st); }
  true`;

for (const scheme of ['light', 'dark']) {
  await load(scheme); await ev(LIB);
  /* ① */
  const r1 = JSON.parse(await ev(`JSON.stringify((() => { const bad = []; const v = __vis(); for (const s of v) { const sh = __shape(s); const st = getComputedStyle(sh).stroke; const c = getComputedStyle(s).color; if (st !== c) bad.push((s.closest('[class]')?.className?.baseVal ?? '') + ' ' + st + '≠' + c); } return { n: v.length, bad: bad.slice(0, 4), nb: bad.length }; })())`));
  claim(`① 圖示色＝字色（${scheme}）`, r1.n >= 40 && r1.nb === 0, `${r1.n} 顆可見圖示，不一致 ${r1.nb}${r1.nb ? '：' + r1.bad.join(' | ') : ''}`);
  /* ⑪ */
  const r11 = JSON.parse(await ev(`JSON.stringify((() => { const low = []; for (const s of __vis()) { if (s.closest('[disabled]')) continue; const st = getComputedStyle(__shape(s)).stroke; const r = __cr(st, __bg(s)); if (r < 3) low.push((s.parentElement.className || s.parentElement.tagName) + ' ' + st + ' on ' + __bg(s) + ' = ' + r.toFixed(2)); } return { nb: low.length, low: [...new Set(low)].slice(0, 5) }; })())`));
  claim(`⑪ 圖示對底色 ≥3:1（${scheme}，不含 disabled）`, r11.nb === 0, r11.nb ? `${r11.nb} 顆不足：${r11.low.join(' | ')}` : '全部 ≥3');
  /* ⑫ */
  const r12 = await ev(`(() => { const b = document.querySelector('.si-btn--brand'); return __cr(getComputedStyle(b).color, getComputedStyle(b).backgroundColor).toFixed(2); })()`);
  claim(`⑫ brand 按鈕白字 ≥4.5（${scheme}）`, +r12 >= 4.5, `${r12}:1（原站 #F56565 為 3.03）`);
}

await load('light'); await ev(LIB);
/* ② ③ ④ */
const r2 = JSON.parse(await ev(`JSON.stringify((() => {
  const host = document.createElement('div'); document.body.append(host);
  host.innerHTML = window.__probeSvg = document.querySelector('[data-si-probe="wall"] svg').outerHTML;
  const s = host.firstElementChild; const sh = __shape(s); const out = { attr: s.getAttribute('stroke-width') };
  const at = (v) => { host.style.setProperty('--si-stroke', v); return getComputedStyle(sh).strokeWidth; };
  out.s1 = at('1'); out.s3 = at('3'); out.s5 = at('5'); out.s01 = at('0.1'); host.style.removeProperty('--si-stroke');
  host.style.setProperty('--si-icon-px', '48'); out.w48 = s.getBoundingClientRect().width + '×' + s.getBoundingClientRect().height; host.style.removeProperty('--si-icon-px');
  out.mods = [16, 20, 24, 32, 48].map(n => { s.setAttribute('class', 'si-icon si-icon--' + n); return Math.round(s.getBoundingClientRect().width); }).join(',');
  host.remove(); return out; })())`));
const N = (v) => parseFloat(String(v).replace(/[^\d.\-]/g, ''));
claim('② CSS 旋鈕壓過 SVG 屬性', r2.attr === '2' && N(r2.s1) === 1 && N(r2.s3) === 3, `屬性 stroke-width="${r2.attr}"；--si-stroke:1 → ${r2.s1}、3 → ${r2.s3}`);
claim('③ 線寬 clamp 0.5–3', N(r2.s5) === 3 && N(r2.s01) === 0.5, `5 → ${r2.s5}、0.1 → ${r2.s01}`);
claim('④ 尺寸旋鈕與修飾類', r2.w48 === '48×48' && r2.mods === '16,20,24,32,48', `--si-icon-px:48 → ${r2.w48}；修飾類 ${r2.mods}`);

/* ⑤ */
const r5 = JSON.parse(await ev(`JSON.stringify((() => { const m = (sel) => [...document.querySelectorAll(sel + ' svg')].map(s => { const w = s.getBoundingClientRect().width; return +(__num(getComputedStyle(__shape(s)).strokeWidth) * w / 24).toFixed(3); }); return { fixed: m('[data-si-probe="sizes-fixed"]'), scaling: m('[data-si-probe="sizes-scaling"]') }; })())`));
claim('⑤ 固定線寬：螢幕上一樣粗', r5.fixed.length === 5 && r5.fixed.every(x => Math.abs(x - 2) < 0.01) && r5.scaling[0] < 1.5 && r5.scaling[4] > 3.9, `fixed ${r5.fixed.join('/')}；scaling ${r5.scaling.join('/')}`);

/* ⑥ calc vs vector-effect 截圖 */
await ev(`(() => { const box = document.createElement('div'); box.id = 'cmp'; box.style.cssText = 'position:fixed;left:0;top:0;z-index:99;display:flex;gap:16px;padding:16px;background:#fff;color:#000';
  const src = document.querySelector('[data-si-probe="wall"] svg').outerHTML; box.innerHTML = '<span id="ca" class="si-fixed-stroke" style="--si-icon-px:48">' + src + '</span><span id="cb" style="--si-icon-px:48">' + src + '</span>';
  document.body.append(box); box.querySelectorAll('#cb svg *').forEach(e => e.style.vectorEffect = 'non-scaling-stroke'); return true; })()`);
/* 🔴 clip 是文件座標，getBoundingClientRect 是視窗座標 —— 要加 scrollX/Y（第一版沒加，捲動後截到的是空白）*/
const absRect = async (sel) => JSON.parse(await ev(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return JSON.stringify({ x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }); })()`));
const inkPixels = async (png) => +(await ev(`new Promise(res => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 600) n++; res(n); }; im.src = 'data:image/png;base64,${png}'; })`));
const shot = async (sel) => { const r = await absRect(sel); return (await S('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: 2 } })).result.data; };
const [ca, cb] = [await shot('#ca svg'), await shot('#cb svg')];
const swB = await ev(`getComputedStyle(document.querySelector('#cb svg path, #cb svg circle')).strokeWidth + ' / ' + getComputedStyle(document.querySelector('#ca svg path, #ca svg circle')).strokeWidth`);
const inkA = await inkPixels(ca);
claim('⑥ calc 固定線寬 ≡ vector-effect: non-scaling-stroke（截圖）', ca === cb && inkA > 200, `${ca === cb ? '位元組相同' : '不同'}，有墨像素 ${inkA}（空白截圖會是 0）（vector-effect 側 / calc 側 computed：${swB}）`);
await ev(`document.getElementById('cmp').remove(), true`);

/* ⑦ 紅線 1 */
const r7 = JSON.parse(await ev(`JSON.stringify((() => { const bad = []; let rules = 0, blocked = 0;
  const walk = (list) => { for (const r of list) { if (r.cssRules) walk(r.cssRules); if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } } if (!r.style) continue; rules++;
    const sel = String(r.selectorText || ''); const st = r.style.getPropertyValue('stroke'); if (/si-icon|svg/.test(sel) && st && !/currentcolor/i.test(st)) bad.push(sel + ' { stroke: ' + st + ' }');
    if (!/si-icon|svg/.test(sel) && st) bad.push('非圖示選擇器寫了 stroke：' + sel); } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { blocked++; } }
  const inline = [...document.querySelectorAll('svg[style], svg [style]')].length;
  return { rules, blocked, bad, inline }; })())`));
claim('⑦ 紅線 1：沒有任何規則替圖示指定顏色、svg 無 inline style', r7.rules >= 80 && r7.blocked === 0 && r7.bad.length === 0 && r7.inline === 0, `走訪 ${r7.rules} 條規則（blocked ${r7.blocked}）；違規 ${r7.bad.length}${r7.bad.length ? '：' + r7.bad.slice(0, 3).join(' | ') : ''}；inline style ${r7.inline}`);

/* ⑩ hover 只改 color */
const cardSel = '.si-features a.si-card';
const pos = JSON.parse(await ev(`(() => { const c = document.querySelector('${cardSel}'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return JSON.stringify({ x: r.x + r.width / 2, y: r.y + 10 }); })()`));
const before = await ev(`getComputedStyle(__shape(document.querySelector('${cardSel} svg'))).stroke`);
await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pos.x, y: pos.y });
await new Promise(r => setTimeout(r, 400));
const after = await ev(`getComputedStyle(__shape(document.querySelector('${cardSel} svg'))).stroke`);
const accentLight = 'rgb(196, 80, 80)';   /* --si-accent-ink 的 light 值 #C45050 */
claim('⑩ hover 只改 color，圖示跟上', before !== after && after === accentLight, `${before} → ${after}`);
await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });

/* ⑬ customizer */
const r13v = JSON.parse(await ev(`(async () => {
  const card = document.querySelector('.si-customizer'); const ic = card.querySelector('[data-si-probe="preview"] svg'); const sh = __shape(ic);
  const snap = () => [...card.querySelectorAll('[data-si-probe="preview"] svg')].map(s => [...s.attributes].map(a => a.name + '=' + a.value).join(' ')).join('|');
  const attrs0 = snap();
  const set = (id, v) => { const el = document.getElementById(id); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  const sw = () => __num(getComputedStyle(sh).strokeWidth) + 'px';
  set('si-stroke', '1'); const a = sw();
  set('si-size', '48'); const b = ic.getBoundingClientRect().width;
  set('si-fixed', true); const c = sw();
  set('si-color', '#00aa00'); const d = getComputedStyle(sh).stroke;
  const same = attrs0 === snap();
  card.querySelector('.si-icon-btn').click(); const e = sw() + ' ' + ic.getBoundingClientRect().width;
  return JSON.stringify({ a, b, c, d, same, e });
})()`));
claim('⑬ customizer 只寫變數，圖示跟著變、屬性不動', r13v.a === '1px' && r13v.b === 48 && r13v.c === '0.5px' && r13v.d === 'rgb(0, 170, 0)' && r13v.same && r13v.e === '2px 24', `sw1→${r13v.a}；size48→${r13v.b}；+fixed→${r13v.c}；color→${r13v.d}；svg 屬性不變 ${r13v.same}；reset→${r13v.e}`);

/* ⑭ 行內基線 */
const r14 = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('.si-prose p')].slice(0, 2).map(p => { const icon = p.querySelector('svg.si-icon'); const rng = document.createRange();
  const tb = (node) => { rng.selectNodeContents(node); const rs = [...rng.getClientRects()]; return rs.length ? rs[rs.length - 1].bottom : null; };
  const prev = icon.closest('.si-inline') ? icon.closest('.si-inline').previousSibling : icon.previousSibling; const next = icon.nextSibling;
  return { prev: tb(prev), next: tb(next) }; }))`));
claim('⑭ 行內圖示不拆基線', r14.every(o => o.prev != null && o.next != null && Math.abs(o.prev - o.next) <= 0.5), r14.map(o => `${o.prev?.toFixed(1)}/${o.next?.toFixed(1)}`).join('；'));

/* ⑧ 退路：拿掉樣式表 */
await ev(`document.querySelector('link[rel=stylesheet]').remove(), document.querySelectorAll('style').forEach(s => s.remove()), true`);
await new Promise(r => setTimeout(r, 200));
const r8 = JSON.parse(await ev(`JSON.stringify((() => { const v = [...document.querySelectorAll('svg.si-icon')].slice(0, 30); const bad = v.filter(s => { const sh = __shape(s); const cs = getComputedStyle(sh); const r = s.getBoundingClientRect(); return cs.fill !== 'none' && !sh.hasAttribute('fill') || cs.stroke !== getComputedStyle(s).color || Math.round(r.width) !== 24 || cs.strokeWidth !== '2px'; }); return { n: v.length, nb: bad.length }; })())`));
claim('⑧ 樣式表載不到時屬性接手', r8.n === 30 && r8.nb === 0, `抽 ${r8.n} 顆，不是「fill none／stroke＝字色／24px／2px」的 ${r8.nb} 顆`);

/* ⑨ 先記下「非 forced」時同一批元素的畫面色，⑨ 要求 forced 下畫面色必須**不同**（否則 forced-color-adjust: none 也會過）*/
await load('light'); await ev(LIB);
const normalColors = JSON.parse(await ev(`JSON.stringify(['.si-brand svg', '.si-nav .si-icon-btn svg', '.si-features .si-card svg', '.si-link svg', '.si-callout svg', '[data-si-probe="wall"] svg', '.si-btn--brand svg', '.si-prose .si-inline svg'].map(sel => getComputedStyle(document.querySelector(sel)).color))`));
/* ⑨ forced-colors —— 🔴 量像素不量 computed：forced-colors 下 computed color 已是系統色，
      但 computed stroke（currentColor）仍回作者色（實測 rgb(246,115,115)），而畫面是系統色（實測黃 255,255,0）。
      所以這條看截圖：每顆抽樣圖示的「非底色主色」必須＝它的 computed color。 */
await load('light', [{ name: 'forced-colors', value: 'active' }]); await ev(LIB);
const picks = JSON.parse(await ev(`JSON.stringify(['.si-brand svg', '.si-nav .si-icon-btn svg', '.si-features .si-card svg', '.si-link svg', '.si-callout svg', '[data-si-probe="wall"] svg', '.si-btn--brand svg', '.si-prose .si-inline svg'].map(sel => { const s = document.querySelector(sel); s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); return { sel, x: r.x, y: r.y, w: r.width, h: r.height, color: getComputedStyle(s).color, stroke: getComputedStyle(__shape(s)).stroke }; }))`));
let fcBad = [], fcStale = 0, fcSame = 0;
for (const [i, p] of picks.entries()) {
  if (p.color === normalColors[i]) fcSame++;
  await ev(`document.querySelector('${p.sel.replace(/'/g, "\\'")}').scrollIntoView({ block: 'center' }), true`);
  const r = await absRect(p.sel.replace(/'/g, "\\'"));
  const png = (await S('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: 4 } })).result.data;
  const top = JSON.parse(await ev(`new Promise(res => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height).data; const h = {}; for (let i = 0; i < d.length; i += 4) { const k = 'rgb(' + d[i] + ', ' + d[i + 1] + ', ' + d[i + 2] + ')'; h[k] = (h[k] || 0) + 1; } res(JSON.stringify(Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, 6).map(e => e[0] + '×' + e[1]))); }; im.src = 'data:image/png;base64,${png}'; })`));
  const fcTop = top.map(t => t.split('×')[0]); const authorSeen = fcTop.slice(1).includes(p.stroke) && p.stroke !== p.color;   /* 第 1 名是底色；作者色剛好＝系統底色（brand 鈕的白字）時不算 */ if (!fcTop.slice(0, 2).includes(p.color) || authorSeen) fcBad.push(`${p.sel}: 畫面 ${top.join('/')}，字色 ${p.color}`);
  if (p.stroke !== p.color) fcStale++;
}
const fcOn = await ev(`matchMedia('(forced-colors: active)').matches`);
claim('⑨ forced-colors 下圖示畫成系統字色（截圖）', fcOn && fcBad.length === 0 && fcSame <= 2, `forced=${fcOn}，抽 ${picks.length} 顆，字色與非 forced 相同 ${fcSame}（≤2：白字本來就是系統色）；畫面主色≠字色 ${fcBad.length}${fcBad.length ? '：' + fcBad.slice(0, 2).join(' | ') : ''}（computed stroke 停在作者色的 ${fcStale} 顆 —— 只是讀值，畫面正確）`);

const ok = results.filter(r => r.ok).length;
console.log(`\n${ok}/${results.length} 成立`);
sock.close(); kill();
process.exit(ok === results.length ? 0 : 1);
