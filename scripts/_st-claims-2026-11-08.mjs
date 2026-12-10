#!/usr/bin/env node
/* _st-claims-2026-11-08.mjs — sprite-tint 主張腳本（bundles/sprite-tint/examples/ui-kit.html，真 Chrome）
 *
 * 🔴 <use> 的複本在 shadow tree 裡 —— getComputedStyle 拿不到裡面 path 的值，
 *    所以「畫成什麼顏色／多粗」一律量截圖像素，computed 只用來讀「應該是什麼」。
 *
 *   ① 圖示色＝外層字色（截圖）：抽樣圖示的畫面主色 ＝ 該 <svg> 的 computed color
 *   ② 紅線 1：沒有任何規則對 path／use／symbol／.st-icon 指定非 currentColor／none 的 fill 或 stroke；svg／use 無 inline style
 *   ③ 平台事實：外部選擇器碰不到 <use> 複本（植 `.x path{stroke:red}` ⇒ 0 紅像素；改 color 才變）
 *   ④ 線寬旋鈕：--st-stroke 16 < 32 < 48 的墨量嚴格遞增，且 32 與「不掛 class」相同
 *   ⑤ 尺寸旋鈕：size 列 16／32／48 實寬；格子圖示 32
 *   ⑥ 變體 ＝ 換 href：outline／filled／sharp 三顆墨量兩兩不同；toggle 點 Filled 後 21 格 href 全變、class 與其他屬性不變
 *   ⑦ forced-colors：圖示畫面色 ＝ 系統字色，且與非 forced 時不同
 *   ⑧ 非文字對比：每個可見圖示的字色對實際底色 ≥3:1
 *   ⑨ 樣式表載不到：outline 圖示仍是線稿（墨量 ≤ 載入時的 1.3 倍；灌實會到數倍）
 *   ⑩ 文字對比：連結、按鈕字、未選中 toggle 對底 ≥4.5
 *   ⑪ 互動：點格子 ⇒ aria-pressed、底色 catskill、toast 開＋名稱更新；hover 有陰影而圖示色不變
 *
 * 用法：node scripts/_st-claims-2026-11-08.mjs
 *       BUNDLE_DIR=/tmp/x node scripts/_st-claims-2026-11-08.mjs     # 驗副本（負向控制用）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = process.env.BUNDLE_DIR || path.join(ROOT, 'bundles', 'sprite-tint');
const KIT = 'file://' + path.join(BUNDLE, 'examples', 'ui-kit.html');
if (!existsSync(path.join(BUNDLE, 'examples', 'ui-kit.html'))) { console.error('找不到 ui-kit.html'); process.exit(2); }

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-stclaims-'));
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
const load = async (extra = []) => {
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, ...extra] });
  await S('Page.navigate', { url: KIT });
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 150)); if (await ev('document.readyState === "complete" && document.fonts.status === "loaded"')) break; }
  await ev(LIB);
};

const results = [];
const claim = (n, ok, detail) => { results.push({ n, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${n}  ${detail}`); };

const LIB = `
  window.__lum = (c) => { const m = c.match(/[0-9.]+/g).map(Number); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  window.__cr = (a, b) => { const x = __lum(a), y = __lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  window.__bg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; const a = c.match(/[0-9.]+/g); if (a && (a.length < 4 || +a[3] > .9)) return c; } return 'rgb(255, 255, 255)'; };
  window.__vis = () => [...document.querySelectorAll('svg.st-icon')].filter(s => { const r = s.getBoundingClientRect(); return r.width > 0 && getComputedStyle(s).visibility !== 'hidden' && !s.closest('.st-toast:not(.kit-toast)'); });
  if (!document.getElementById('__notrans')) { const st = document.createElement('style'); st.id = '__notrans'; st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.append(st); }
  true`;

/* 截圖：元素 → 顏色直方圖（前 6）與墨量（≠ 底色的像素數）*/
const absRect = async (sel, i = 0) => JSON.parse(await ev(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return JSON.stringify({ x: r.x + scrollX, y: r.y + scrollY, width: Math.max(1, r.width), height: Math.max(1, r.height) }); })()`));
const pix = async (sel, i = 0) => {
  const r = await absRect(sel, i);
  const png = (await S('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: 2 } })).result.data;
  return JSON.parse(await ev(`new Promise(res => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height).data; const h = {}; for (let i = 0; i < d.length; i += 4) { const k = 'rgb(' + d[i] + ', ' + d[i + 1] + ', ' + d[i + 2] + ')'; h[k] = (h[k] || 0) + 1; } const top = Object.entries(h).sort((a, b) => b[1] - a[1]); const bg = top[0][0]; const ink = top.slice(1).reduce((s, e) => s + e[1], 0); res(JSON.stringify({ bg, top: top.slice(0, 6).map(e => e[0]), ink })); }; im.src = 'data:image/png;base64,${png}'; })`));
};
const colorOf = async (sel, i = 0) => ev(`getComputedStyle(document.querySelectorAll(${JSON.stringify(sel)})[${i}]).color`);

const SAMPLES = ['.st-brand svg', '.st-nav .st-btn svg', '.st-search svg', '#grid .st-cell svg', '[data-st-probe="tint"] svg', '[data-st-probe="tint"] svg:nth-of-type(1)', '.st-note--warn svg', '.st-note:not(.st-note--warn) svg', '.kit-toast svg'];

await load();
/* ① */
{
  const sels = [['.st-brand svg', 0], ['.st-nav .st-btn svg', 0], ['.st-search svg', 0], ['#grid .st-cell svg', 3], ['[data-st-probe="tint"] svg', 0], ['[data-st-probe="tint"] svg', 1], ['[data-st-probe="tint"] svg', 2], ['.st-note--warn svg', 0], ['.kit-toast .st-toast__name svg', 0]];
  const bad = [];
  for (const [sel, i] of sels) { const c = await colorOf(sel, i); const p = await pix(sel, i); if (p.top[1] !== c && p.top[0] !== c) bad.push(`${sel}[${i}] 畫面 ${p.top.slice(0, 2).join('/')} ≠ ${c}`); }
  claim('① 圖示色＝外層字色（截圖）', bad.length === 0, `抽 ${sels.length} 顆${bad.length ? '；不符：' + bad.slice(0, 3).join(' | ') : '，畫面主色全＝computed color'}`);
}
/* ② */
{
  const r = JSON.parse(await ev(`JSON.stringify((() => { const bad = []; let rules = 0, blocked = 0;
    const walk = (list) => { for (const r of list) { if (r.cssRules) walk(r.cssRules); if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } } if (!r.style) continue; rules++;
      const sel = String(r.selectorText || ''); for (const prop of ['fill', 'stroke']) { const v = r.style.getPropertyValue(prop); if (!v) continue;
        if (/ionicon/.test(sel) && /^(currentcolor|none)$/i.test(v.trim())) continue;
        bad.push(sel + ' { ' + prop + ': ' + v + ' }'); } } };
    for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { blocked++; } }
    const inline = [...document.querySelectorAll('svg.st-icon[style], svg.st-icon [style], use[fill], use[stroke]')].length;
    return { rules, blocked, bad, inline }; })())`));
  claim('② 紅線 1：沒有規則替圖示上色、svg／use 無 inline style 或顏色屬性', r.rules >= 60 && r.blocked === 0 && r.bad.length === 0 && r.inline === 0, `走訪 ${r.rules} 條（blocked ${r.blocked}）；違規 ${r.bad.length}${r.bad.length ? '：' + r.bad.slice(0, 3).join(' | ') : ''}；inline/屬性 ${r.inline}`);
}
/* ③ */
{
  const sel = '[data-st-probe="tint"] svg';
  await ev(`(() => { const st = document.createElement('style'); st.id = '__reach'; st.textContent = '[data-st-probe="tint"]:first-of-type path, [data-st-probe="tint"]:first-of-type use { stroke: rgb(255, 0, 0); fill: rgb(255, 0, 0); }'; document.head.append(st); return true; })()`);
  const a = await pix(sel, 0);
  const redA = a.top.filter(t => t === 'rgb(255, 0, 0)').length;
  await ev(`document.getElementById('__reach').remove(); document.querySelector('${sel}').closest('figure').style.color = 'rgb(255, 0, 0)'; true`);
  const b = await pix(sel, 0);
  await ev(`document.querySelector('${sel}').closest('figure').style.color = ''; true`);
  /* 🔴 use 上的 fill 會穿過去（繼承）——但只影響沒指定 fill 的元素；.ionicon 已明寫 currentColor，所以也到不了 */
  claim('③ 外部選擇器碰不到 <use> 複本；只有 color 穿得過去', redA === 0 && b.top.includes('rgb(255, 0, 0)'), `植 path/use 紅規則 ⇒ 畫面前 6 色含紅 ${redA}；改祖先 color 紅 ⇒ 含紅 ${b.top.includes('rgb(255, 0, 0)')}`);
}
/* ④ */
{
  const inks = []; for (let i = 0; i < 3; i++) inks.push((await pix('[data-st-probe="stroke"] svg', i)).ink);
  const plain = await ev(`(() => { const f = document.querySelectorAll('[data-st-probe="stroke"]')[1]; return getComputedStyle(f).getPropertyValue('--st-stroke').trim(); })()`);
  claim('④ --st-stroke 16 < 32 < 48（墨量）', inks[0] < inks[1] && inks[1] < inks[2] && inks[0] > 200 && plain === '32', `墨量 ${inks.join(' / ')}；預設格 --st-stroke=${plain}`);
}
/* ⑤ */
{
  const w = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-st-probe="size"] svg')].map(s => Math.round(s.getBoundingClientRect().width) + '×' + Math.round(s.getBoundingClientRect().height)).concat(Math.round(document.querySelector('#grid svg').getBoundingClientRect().width)))`));
  claim('⑤ 尺寸旋鈕：16／32／48，格子 32', w.join(',') === '16×16,32×32,48×48,32', w.join(', '));
}
/* ⑥ */
{
  const inks = []; for (let i = 0; i < 3; i++) inks.push((await pix('[data-st-probe="variant"] svg', i)).ink);
  const distinct = new Set(inks).size === 3 && Math.min(...inks) > 200;
  const r = JSON.parse(await ev(`(() => { const cells = [...document.querySelectorAll('#grid .st-cell svg')]; const snap = () => cells.map(s => [...s.attributes].map(a => a.name + '=' + a.value).join(' ')).join('|');
    const h0 = cells.map(s => s.querySelector('use').getAttribute('href')); const a0 = snap();
    document.querySelector('.st-toggle button[data-variant="filled"]').click();
    const h1 = cells.map(s => s.querySelector('use').getAttribute('href')); const a1 = snap();
    const ok = h0.every((h, i) => h.endsWith('-outline') && h1[i] === h.replace(/-outline$/, ''));
    document.querySelector('.st-toggle button[data-variant="outline"]').click();
    return JSON.stringify({ n: cells.length, ok, sameAttrs: a0 === a1, ex: h0[0] + '→' + h1[0] }); })()`));
  claim('⑥ 變體＝換 href 後綴', distinct && r.n === 21 && r.ok && r.sameAttrs, `outline/filled/sharp 墨量 ${inks.join(' / ')}；toggle ${r.n} 格 ${r.ex}，href 全對 ${r.ok}，svg 屬性不變 ${r.sameAttrs}`);
}
/* ⑧ */
{
  const r = JSON.parse(await ev(`JSON.stringify((() => { const low = []; const v = __vis(); for (const s of v) { const c = getComputedStyle(s).color; const b = __bg(s); const x = __cr(c, b); if (x < 3) low.push((s.parentElement.className || s.parentElement.tagName) + ' ' + c + ' on ' + b + ' = ' + x.toFixed(2)); } return { n: v.length, nb: low.length, low: [...new Set(low)].slice(0, 4) }; })())`));
  claim('⑧ 圖示對底色 ≥3:1', r.n >= 35 && r.nb === 0, `${r.n} 顆可見圖示${r.nb ? '；不足 ' + r.nb + '：' + r.low.join(' | ') : '，全部 ≥3'}`);
}
/* ⑩ */
{
  /* 🔴 opacity 要混進去：負向控制 toggleorig（原站 opacity .5）第一輪全綠 —— __cr 只讀 color，看不到 opacity */
  const r = JSON.parse(await ev(`JSON.stringify((() => { const m = (sel) => { const e = document.querySelector(sel); let op = 1; for (let n = e; n; n = n.parentElement) op *= +getComputedStyle(n).opacity;
      const c = getComputedStyle(e).color.match(/[0-9.]+/g).map(Number), b = __bg(e).match(/[0-9.]+/g).map(Number); const a = op * (c.length > 3 ? c[3] : 1);
      const mix = 'rgb(' + [0, 1, 2].map(i => Math.round(c[i] * a + b[i] * (1 - a))).join(', ') + ')'; return +__cr(mix, __bg(e)).toFixed(2); };
    return { link: m('.st-lead .st-link'), btn: m('.st-nav .st-btn'), toggleOff: m('.st-toggle button[aria-pressed="false"]'), toggleOn: m('.st-toggle button[aria-pressed="true"]'), nav: m('.st-nav__item:not([aria-current])') }; })())`));
  claim('⑩ 文字對比 ≥4.5（連結／按鈕／toggle 兩態／nav）', Object.values(r).every(x => x >= 4.5), JSON.stringify(r));
}
/* ⑪ */
{
  const pos = JSON.parse(await ev(`(() => { const c = document.querySelectorAll('#grid .st-cell')[5]; c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); })()`));
  const c0 = await ev(`getComputedStyle(document.querySelectorAll('#grid .st-cell')[5]).color`);
  await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pos.x, y: pos.y });
  await new Promise(r => setTimeout(r, 200));
  const hov = JSON.parse(await ev(`JSON.stringify({ sh: getComputedStyle(document.querySelectorAll('#grid .st-cell')[5]).boxShadow, c: getComputedStyle(document.querySelectorAll('#grid .st-cell')[5]).color })`));
  await S('Input.dispatchMouseEvent', { type: 'mousePressed', x: pos.x, y: pos.y, button: 'left', clickCount: 1 });
  await S('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pos.x, y: pos.y, button: 'left', clickCount: 1 });
  await new Promise(r => setTimeout(r, 200));
  const st = JSON.parse(await ev(`JSON.stringify((() => { const cells = document.querySelectorAll('#grid .st-cell'); const t = document.querySelector('.st-toast:not(.kit-toast)');
    return { pressed: [...cells].filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.name), bg: getComputedStyle(cells[5]).backgroundColor, open: t.dataset.open, name: t.querySelector('.st-toast__name').textContent, href: t.querySelector('use').getAttribute('href') }; })())`));
  const name5 = await ev(`document.querySelectorAll('#grid .st-cell')[5].dataset.name`);
  claim('⑪ 互動：hover 長陰影（圖示色不變）、點選 ⇒ 選中＋toast', /rgba\(0, 0, 0, 0.1\)/.test(hov.sh) && hov.c === c0 && st.pressed.join() === name5 && st.bg === 'rgb(236, 240, 246)' && st.open === 'true' && st.name === name5 + '-outline' && st.href === '#' + name5 + '-outline',
    `hover 陰影 ${/rgba\(0, 0, 0, 0.1\)/.test(hov.sh)}、色 ${c0}→${hov.c}；選中 [${st.pressed}] 底 ${st.bg}；toast ${st.open} 「${st.name}」${st.href}`);
}
/* ⑦ forced-colors（先記非 forced 的色）*/
{
  const sels = [['.st-brand svg', 0], ['[data-st-probe="tint"] svg', 0], ['[data-st-probe="tint"] svg', 1], ['#grid .st-cell svg', 2], ['.st-note--warn svg', 0]];
  const normal = []; for (const [s, i] of sels) normal.push(await colorOf(s, i));
  await load([{ name: 'forced-colors', value: 'active' }]);
  const fcOn = await ev(`matchMedia('(forced-colors: active)').matches`);
  const bad = []; let same = 0;
  for (const [k, [s, i]] of sels.entries()) { const c = await colorOf(s, i); if (c === normal[k]) { same++; bad.push(`${s}[${i}] 字色與非 forced 相同 ${c}`); } const p = await pix(s, i); if (!p.top.slice(0, 2).includes(c)) bad.push(`${s}[${i}] 畫面 ${p.top.slice(0, 2).join('/')}，字色 ${c}`); }
  claim('⑦ forced-colors 下畫成系統字色（截圖）', fcOn && bad.length === 0 && same === 0, `forced=${fcOn}，抽 ${sels.length}，與非 forced 同色 ${same}；問題 ${bad.length}${bad.length ? '：' + bad.slice(0, 3).join(' | ') : ''}`);
}
/* ⑨ 樣式表載不到 */
{
  await load();
  const sel = '[data-st-probe="variant"] svg'; /* [0] = chatbubble-outline */
  const a = (await pix(sel, 0)).ink;
  await ev(`document.querySelector('link[rel=stylesheet]').remove(); document.querySelectorAll('head style').forEach(s => s.remove()); document.querySelectorAll('[data-st-probe="variant"] svg').forEach(s => { s.setAttribute('width', 48); s.setAttribute('height', 48); }); true`);
  await new Promise(r => setTimeout(r, 200));
  const b = (await pix(sel, 0)).ink;
  claim('⑨ 樣式表載不到時 outline 仍是線稿', b > 200 && b <= a * 1.3, `載入時墨量 ${a}；拿掉樣式表後 ${b}（${(b / a).toFixed(2)} 倍）`);
}

const ok = results.filter(r => r.ok).length;
console.log(`\n${ok}/${results.length} 成立`);
sock.close(); kill();
process.exit(ok === results.length ? 0 : 1);
