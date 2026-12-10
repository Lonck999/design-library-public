#!/usr/bin/env node
/* _se-claims-2026-11-11.mjs — settle-curve 的主張驗證（開真瀏覽器量 examples/ui-kit.html）
 *
 * 主張（README「四條紅線」與機制表逐條對應）：
 *  ① 曲線 token 逐字等於原站：7 條 --se-ease-* 的停點與 captures/clerk 裡同名來源（styles.css 規則／page.html inline）完全相同
 *  ② 曲線是彈簧：[css] 來源的 4 條，以 spring(visualDuration,bounce) 解析解重算，最大誤差 < 0.003（_spring-fit 同一個模型）
 *  ③ 元件真的在用：每個會動的（元件,屬性）computed transition-timing-function 等於它該配的那條 token
 *  ④ 紅線 2：opacity／filter 的曲線峰值 ≤ 1（不回彈）；按壓與泡泡位移的峰值 > 1（回彈）
 *  ⑤ 紅線 3：時長與曲線成對 —— 每個（元件,屬性）的 transition-duration 等於該 token 的 --se-dur-*
 *  ⑥ 真的過衝：按住 Copy 按鈕再放開，逐 4ms 取樣 computed scale，最大值 > 1.004 且最後回到 1（原站峰值 1.0098）
 *  ⑦ 回落而非停住：泡泡散開時逐 4ms 取樣 translate，越過終點後再回到終點（原站 std-bounce 峰值 1.0222）
 *  ⑧ 紅線 4：prefers-reduced-motion: reduce 下，所有 .se-* 元素沒有活的 transition（visibility 除外）
 *  ⑨ 退路：@supports not (linear()) 區塊存在，且其中每一條 --se-ease-* 都改成 var(--se-ease-fallback)
 *  ⑩ 手風琴：點開後 1 秒內 4ms 取樣，介於 0 與最終高度之間的不同高度 ≥ 5 個（＝真的在插值，不是離散跳）
 *  ⑪ 紅線 1：元件 CSS（layout.css／motion.css，去註解後）沒有 cubic-bezier(、linear(、ease 關鍵字（只准 var(--se-ease-*)；`visibility 0s linear` 是離散屬性不算）
 *  ⑫ 暗色：.dark 下 --se-ink 是白、膠囊 vs 外層對比 ≥ 亮色版（預覽圖曾看不出膠囊邊）
 *  ⑬ 泡泡看得見：亮／暗兩組泡泡各 4 顆、底色 4 種不同、且沒有一顆等於膠囊底（預覽圖第三輪：特異度輸了 ⇒ 四顆全白）
 * 最後一行輸出 ASCII：REDS=,1,5,（負向控制讀這行）
 * 用法：node scripts/_se-claims-2026-11-11.mjs [bundle]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = process.argv[2] || 'settle-curve';
const BD = path.join(ROOT, 'bundles', BUNDLE);
const KIT = 'file://' + path.join(BD, 'examples', 'ui-kit.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sec-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };

const NUM = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬';
const results = [];
const claim = (n, ok, detail) => { results.push({ n, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${n}  ${detail}`); };
const safe = async (n, fn) => { try { await fn(); } catch (e) { claim(n, false, 'ERROR ' + e.message.slice(0, 160)); } };

/* ── 原站曲線（從 capture 讀，不在這裡另寫數字）── */
const ocss = readFileSync(path.join(ROOT, 'captures/clerk/styles.css'), 'utf8');
const ohtml = readFileSync(path.join(ROOT, 'captures/clerk/page.html'), 'utf8');
const norm = s => s.replace(/\s+/g, ' ').replace(/(^|[ ,(])\./g, '$10.').trim();
const lin = (src, re) => { const m = src.match(re); return m ? norm(m[1]) : null; };
const SRC = {
  'quick':        lin(ocss, /opacity_spring\\\(0\\\.08\\,0\\\)\\,scale_spring\\\(0\\\.08\\,0\\\)\\\]\s*\{[^}]*?opacity 0\.2s linear\(([^)]*)\)/),
  'quick-bounce': lin(ocss, /scale_spring\\\(0\\\.12\\,0\\\.3\\\)_80ms\\\]:is\(:where\(\.group\):hover \*\)\s*\{[^}]*?scale 0\.2s linear\(([^)]*)\)/),
  'fade':         lin(ohtml, /transition:opacity 350ms linear\((0, 0\.3049[^)]*)\)/),
  'press':        lin(ohtml, /transition:--prompt-press 300ms linear\(([^)]*)\)/),
  'std':          lin(ocss, /height_spring\\\(175ms\\\)[^{]*\{[^}]*?height \.35s linear\(([^)]*)\)/),
  'std-bounce':   lin(ohtml, /transform 350ms linear\((0 0%, 0\.2312[^)]*)\)/),
  'slow':         lin(ocss, /grid-template-rows_spring\\\(0\\\.3\\,0\\\)\\,transform_spring\\\(0\\\.12\\,0\\\)[^{]*\{[^}]*?grid-template-rows 0\.6s linear\(([^)]*)\)/),
};
const SPRING_ARGS = { 'quick': [0.08, 0], 'quick-bounce': [0.12, 0.3], 'std': [0.175, 0], 'slow': [0.3, 0] };
const DUR = { 'quick': 0.2, 'quick-bounce': 0.2, 'std': 0.35, 'slow': 0.6 };
const stops = l => { const p = l.split(',').map(s => s.trim().split(/\s+/)); return p.map((q, i) => [q[1] ? parseFloat(q[1]) / 100 : i / (p.length - 1), parseFloat(q[0])]); };
const springX = (t, vd, b) => { const w = 2 * Math.PI / (1.2 * vd), z = 1 - b; if (z >= 1) return 1 - (1 + w * t) * Math.exp(-w * t); const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); };

async function load(extra = {}) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: extra.reduced ? 'reduce' : 'no-preference' },
    { name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.navigate', { url: KIT });
  await sleep(900);
}

await send('Page.enable');
await load();

const tok = await ev(`(() => { const cs = getComputedStyle(document.documentElement); const o = {};
  for (const n of ['quick','quick-bounce','fade','press','std','std-bounce','slow']) o[n] = { ease: cs.getPropertyValue('--se-ease-' + n).trim(), dur: cs.getPropertyValue('--se-dur-' + n).trim() }; return o; })()`);
const tlin = n => { const m = (tok[n]?.ease || '').match(/^linear\((.*)\)$/); return m ? norm(m[1]) : null; };
/* 🔴 computed 會把 linear(0, .3763, …) 序列化成 linear(0 0%, 0.3763 11.1111%, …)；getPropertyValue 回原字串 ⇒ 字串比較必然不等。
   比「展開後的 (位置,值) 序列」，容差 1e-4（序列化保留 4–6 位）*/
const sameCurve = (a, b) => { if (!a || !b) return false; const x = stops(a), y = stops(b); return x.length === y.length && x.every(([p, v], i) => Math.abs(p - y[i][0]) < 1e-4 && Math.abs(v - y[i][1]) < 1e-4); };

await safe('①', async () => {
  const missing = Object.keys(SRC).filter(n => !SRC[n]);
  const bad = Object.keys(SRC).filter(n => !SRC[n] || tlin(n) !== SRC[n]);
  claim('①', bad.length === 0, `7 條 token 與原站停點逐字相同：${7 - bad.length}/7` + (bad.length ? `；不同：${bad.join(',')}` : '') + (missing.length ? `（原站來源 regex 沒抓到：${missing.join(',')}）` : ''));
});

await safe('②', async () => {
  const errs = Object.entries(SPRING_ARGS).map(([n, [vd, b]]) => {
    const st = stops(tlin(n) || '0,1'); return [n, Math.max(...st.map(([p, v]) => Math.abs(springX(p * DUR[n], vd, b) - v)))];
  });
  const worst = Math.max(...errs.map(e => e[1]));
  claim('②', worst < 0.003, `[css] 4 條以 spring(vd,bounce) 重算，最大誤差 ${worst.toFixed(5)}（${errs.map(e => e[0] + ' ' + e[1].toFixed(4)).join('、')}）`);
});

const MAP = [
  ['.kit-hero .se-prompt__action', '--se-press', 'press'],
  ['.kit-hero .se-prompt__idle', 'opacity', 'fade'],
  ['.kit-hero .se-prompt__idle', 'filter', 'fade'],
  ['.kit-hero .se-prompt__idle', 'scale', 'fade'],
  ['.kit-hero .se-bubbles > span', 'translate', 'std-bounce'],
  ['.se-card__icon', 'scale', 'quick-bounce'],
  ['.se-disc__body', 'grid-template-rows', 'slow'],
  ['.se-disc__chev', 'rotate', 'std'],
  ['.kit-hero .se-badge', 'opacity', 'quick'],
];
const comp = await ev(`(() => ${JSON.stringify(MAP)}.map(([sel, prop, t]) => { const e = document.querySelector(sel); if (!e) return { sel, prop, t, miss: 1 };
  const cs = getComputedStyle(e); const ps = cs.transitionProperty.split(',').map(s => s.trim());
  const fs = cs.transitionTimingFunction.split(/,(?![^(]*\\))/).map(s => s.trim()); const ds = cs.transitionDuration.split(',').map(s => s.trim());
  const i = ps.indexOf(prop); return { sel, prop, t, i, f: i < 0 ? '' : fs[i % fs.length], d: i < 0 ? '' : ds[i % ds.length] }; }))()`);

await safe('③', async () => {
  const bad = comp.filter(c => c.miss || c.i < 0 || !/^linear\(/.test(c.f) || !sameCurve(c.f.slice(7, -1), tlin(c.t)));
  claim('③', bad.length === 0, `${comp.length - bad.length}/${comp.length} 個（元件,屬性）的 computed 曲線等於該配的 token` + (bad.length ? '；不符：' + bad.map(c => `${c.sel} ${c.prop}→${c.miss ? '找不到元素' : c.i < 0 ? '沒有 transition' : c.f.slice(0, 30)}`).join('｜') : ''));
});

await safe('④', async () => {
  const peak = f => Math.max(...stops(f.slice(7, -1)).map(s => s[1]));
  const ok = c => c.f && /^linear\(/.test(c.f);
  const fades = comp.filter(c => ['opacity', 'filter'].includes(c.prop) && ok(c));
  const moves = comp.filter(c => ['--se-press', 'translate'].includes(c.prop) && ok(c));
  const badF = fades.filter(c => peak(c.f) > 1.0001), badM = moves.filter(c => !(peak(c.f) > 1.0001));
  claim('④', fades.length >= 3 && moves.length >= 2 && !badF.length && !badM.length,
    `opacity/filter ${fades.length} 個峰值全 ≤1：${!badF.length}；按壓/位移 ${moves.length} 個峰值全 >1：${!badM.length}` + (badF.length ? '；淡入淡出卻回彈：' + badF.map(c => c.sel + ' ' + c.prop).join(',') : '') + (badM.length ? '；位移沒回彈：' + badM.map(c => c.sel).join(',') : ''));
});

await safe('⑤', async () => {
  const none = comp.filter(c => !c.d);
  const bad = comp.filter(c => c.d && Math.abs(parseFloat(c.d) - parseFloat(tok[c.t].dur)) > 1e-6);
  claim('⑤', !bad.length && !none.length, `${comp.length - bad.length - none.length}/${comp.length} 個時長等於成對的 --se-dur-*` + (bad.length ? '；不成對：' + bad.map(c => `${c.sel} ${c.prop} ${c.d}≠${tok[c.t].dur}`).join('｜') : ''));
});

await safe('⑥', async () => {
  const p = await ev(`(() => { const b = document.querySelector('.kit-hero .se-prompt'); b.scrollIntoView({ block: 'center' }); const r = b.querySelector('.se-prompt__action').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await sleep(200);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await sleep(450);
  const pressed = await ev(`+getComputedStyle(document.querySelector('.kit-hero .se-prompt__action')).scale`);
  await ev(`window.__p = []; (() => { const e = document.querySelector('.kit-hero .se-prompt__action'); const t0 = performance.now(); const tick = () => { __p.push(+getComputedStyle(e).scale); if (performance.now() - t0 < 700) setTimeout(tick, 4); }; tick(); })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await sleep(800);
  const s = await ev('__p');
  const mx = Math.max(...s), end = s.at(-1);
  /* 🔴 過衝是「相對於位移量」的：0.94 → 1 走 0.06，曲線峰值 1.0098 ⇒ scale 最多 1 + 0.06×0.0098 ≈ 1.0006。
     第一版寫「scale > 1.004」是把曲線值當成 scale 值，量錯對象（G-197 ④）。改比相對過衝 (mx−1)/(1−pressed)。*/
  const rel = (mx - 1) / ((1 - pressed) || 1);
  claim('⑥', pressed < 0.95 && rel > 0.004 && Math.abs(end - 1) < 0.0005 && s.length > 20,
    `按住 scale=${pressed.toFixed(4)}；放開後 ${s.length} 筆取樣，最大 ${mx.toFixed(5)} ⇒ 相對過衝 ${rel.toFixed(4)}（曲線峰值 0.0098），最後 ${end.toFixed(4)}`);
  await sleep(1800);
});

await safe('⑦', async () => {
  /* 🔴 ⑥ 結束時滑鼠還停在膠囊上 ⇒ .se-prompt:hover 已把泡泡散開，第一版量到「起點＝終點」。先移開、等它收回 */
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 }); await sleep(900);
  const r = await ev(`(async () => { const host = document.querySelector('.kit-hero .se-bubbles'); const e = host.children[3];
    const read = () => parseFloat(getComputedStyle(e).translate) || 0; const a = read();
    host.style.setProperty('--se-spread', '1.35'); const s = []; const t0 = performance.now();
    await new Promise(res => { const tick = () => { s.push(read()); if (performance.now() - t0 < 600) setTimeout(tick, 4); else res(); }; tick(); });
    host.style.removeProperty('--se-spread'); return { a, s }; })()`);
  const b = r.s.at(-1), mx = Math.max(...r.s), over = (mx - r.a) / ((b - r.a) || 1);
  claim('⑦', b > r.a + 5 && over > 1.01, `位移 ${r.a.toFixed(2)} → ${b.toFixed(2)}px，途中最大 ${mx.toFixed(2)}（相對過衝 ${over.toFixed(4)}，原站曲線峰值 1.0222）`);
});

await safe('⑩', async () => {
  /* 🔴 第一版只讀「120ms 那一刻」：同一份 bundle 四次量到 2.0／21.6／24.2／26.4px —— transition 起跑時間在 headless 下會晃，
     負向控制兩個沒碰手風琴的植入也因此順帶紅了 ⑩。改成 4ms 連續取樣，數「介於 0 與終值之間」的不同高度有幾個 */
  const r = await ev(`(async () => { const d = document.querySelectorAll('.se-disc')[1]; const h = d.querySelector('.se-disc__head'); const b = d.querySelector('.se-disc__body');
    h.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 100)); const h0 = b.getBoundingClientRect().height; h.click();
    const s = []; const t0 = performance.now(); await new Promise(res => { const tick = () => { s.push(b.getBoundingClientRect().height); if (performance.now() - t0 < 1000) setTimeout(tick, 4); else res(); }; tick(); });
    return { h0, s, exp: d.dataset.expanded, inert: b.hasAttribute('inert') }; })()`);
  const end = r.s.at(-1); const mids = new Set(r.s.filter(v => v > 1 && v < end - 1).map(v => v.toFixed(1)));
  claim('⑩', r.h0 < 1 && end > 10 && mids.size >= 5 && r.exp === 'true' && !r.inert, `高度 ${r.h0.toFixed(1)} → ${end.toFixed(1)}px，${r.s.length} 筆取樣中介於兩端的不同高度 ${mids.size} 個；expanded=${r.exp} inert=${r.inert}`);
});

await safe('⑫', async () => {
  /* 🔴 第一版用正則拆 computed 色字串 —— color-mix 的結果序列化成 oklab(L a b / α)，負號被丟掉、當成 rgb 讀 ⇒ 亮度 0.0010 是假的。
     改成：把顏色畫進 canvas 讀像素（交給瀏覽器解析，G-39），膠囊底先疊在外層底上再比。
     判準：暗色「膠囊 vs 外層」對比 ≥ 亮色版的同一個對比（預覽圖裡亮色版看得出膠囊，就用它當基準，不自己挑門檻）*/
  const r = await ev(`(() => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d');
    const over = (top, base) => { g.clearRect(0, 0, 1, 1); g.fillStyle = base; g.fillRect(0, 0, 1, 1); g.fillStyle = top; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const pair = (hostSel) => { const host = document.querySelector(hostSel); const p = host.querySelector('.se-prompt'); const hb = getComputedStyle(host).backgroundColor; return { host: over(hb, '#fff'), pill: over(getComputedStyle(p).backgroundColor, hb) }; };
    const s = document.createElement('span'); s.style.color = 'var(--se-ink)'; document.querySelector('.kit-dark').appendChild(s); const ink = getComputedStyle(s).color; s.remove();
    return { ink, dark: pair('.kit-dark'), light: pair('.kit-hero') }; })()`);
  const lum = ([R, G, B]) => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(R) + .7152 * f(G) + .0722 * f(B); };
  const cr = ({ host, pill }) => { const a = lum(host), b = lum(pill); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  const d = cr(r.dark), l = cr(r.light);
  claim('⑫', /255, 255, 255/.test(r.ink) && d >= l, `--se-ink=${r.ink}；膠囊 vs 外層對比 暗 ${d.toFixed(3)}（${r.dark.pill}／${r.dark.host}）≥ 亮 ${l.toFixed(3)}（${r.light.pill}／${r.light.host}）`);
});

await safe('⑬', async () => {
  /* 🔴 壞掉的形狀是「被 .se-bubbles > span { background: var(--se-surface) } 蓋掉」⇒ 判準是「沒有一顆等於該主題的 --se-surface」。
     第一版判「4 種不同色」：只植入一顆時是白＋三灰，仍 4 種 ⇒ 植入 bubblespec 全綠（G-185②）*/
  const r = await ev(`[...document.querySelectorAll('.se-bubbles')].map(h => { const s = document.createElement('span'); s.style.color = 'var(--se-surface)'; h.appendChild(s); const surf = getComputedStyle(s).color; s.remove();
    return { surf, b: [...h.children].filter(e => e.tagName === 'SPAN' && e.className).map(e => getComputedStyle(e).backgroundColor) }; })`);
  const bad = r.filter(g => g.b.length !== 4 || g.b.includes(g.surf));
  claim('⑬', r.length >= 2 && !bad.length, `${r.length} 組泡泡，等於 --se-surface 的 ` + r.map(g => g.b.filter(x => x === g.surf).length).join('／') + ' 顆；底色：' + r.map(g => g.b.join('/')).join('｜'));
});

await load({ reduced: true });
await safe('⑧', async () => {
  const r = await ev(`(() => { let n = 0; const on = []; for (const e of document.querySelectorAll('[class*="se-"], .se-bubbles > span')) { n++; const cs = getComputedStyle(e);
    const ps = cs.transitionProperty.split(',').map(s => s.trim()); const ds = cs.transitionDuration.split(',').map(s => parseFloat(s));
    const live = ps.some((p, i) => p !== 'none' && p !== 'visibility' && ds[i % ds.length] > 0);
    if (live) on.push((e.getAttribute('class') || e.tagName) + ':' + cs.transitionProperty.slice(0, 30)); } return { n, on }; })()`);
  claim('⑧', r.n > 20 && r.on.length === 0, `reduce 下 ${r.n} 個 .se-* 元素，仍有 transition 的 ${r.on.length} 個` + (r.on.length ? '：' + r.on.slice(0, 4).join('｜') : ''));
});

await safe('⑨', async () => {
  const sp = readFileSync(path.join(BD, 'tokens/spring.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const at = sp.search(/@supports\s+not\s*\(\s*transition-timing-function:\s*linear\(0,\s*1\)\s*\)\s*\{/);
  const blk = at < 0 ? '' : sp.slice(at);
  const names = ['quick', 'quick-bounce', 'fade', 'press', 'std', 'std-bounce', 'slow'];
  const bad = names.filter(n => !new RegExp(`--se-ease-${n}:\\s*var\\(--se-ease-fallback\\)`).test(blk));
  claim('⑨', blk && !bad.length && /--se-ease-fallback:\s*cubic-bezier/.test(sp), `@supports not 區塊${blk ? '存在' : '不存在'}；7 條中改成 fallback 的 ${7 - bad.length}` + (bad.length ? '；漏：' + bad.join(',') : ''));
});

await safe('⑪', async () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/visibility 0s linear/g, '');
  const hits = ['components/layout.css', 'tokens/motion.css'].flatMap(f =>
    [...strip(readFileSync(path.join(BD, f), 'utf8')).matchAll(/cubic-bezier\(|linear\(|steps\(|(?<![\w-])(ease|ease-in|ease-out|ease-in-out|linear)(?=\s*[,;)])/g)].map(m => f.split('/')[1] + ':' + m[0]));
  claim('⑪', hits.length === 0, `元件 CSS 手寫曲線 ${hits.length} 處` + (hits.length ? '：' + hits.slice(0, 5).join('、') : ''));
});

const reds = results.filter(r => !r.ok).map(r => NUM.indexOf(r.n) + 1).sort((a, b) => a - b);
console.log(`\n${results.filter(r => r.ok).length}/${results.length}`);
console.log('REDS=,' + reds.join(',') + (reds.length ? ',' : ''));
kill(); process.exit(reds.length ? 1 : 0);
