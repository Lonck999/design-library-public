#!/usr/bin/env node
/* _sl-claims-2026-11-12.mjs — spring-ladder 的主張驗證（開真瀏覽器量 examples/ui-kit.html）
 *
 *  ① token 逐字等於原站：20 條 --sl-ease-* 停點、--sl-dur-* 時長，與 captures/airbnb/styles.css 的 --motion-springs-* 數值相同（容差 1e-9）
 *  ② 曲線是彈簧：每條以阻尼彈簧（ω0, ζ）格點擬合，最大誤差 < 0.005；且 ζ 由無回彈→large 單調下降
 *  ③ 元件真的在用、且時長成對：每個（元件,屬性）computed timing 等於該 token、duration 等於同名 --sl-dur-*
 *  ④ 回彈只給幾何：所有 .sl-* 元素上，opacity／color／background-color 的 timing 峰值 ≤ 1；有回彈的屬性全部屬於幾何白名單
 *  ⑤ 選取塊兩條邊：從第 1 段點到第 2 段，右緣（前緣）比左緣早動 ≥ 30ms，兩條邊都過衝（進度峰值 > 1.01）最後停在目標 ±0.5px
 *  ⑥ 地圖標記：選取後價格寬度越過最終值再回落（峰值 > 終值 +0.5px），且最終 > 20px
 *  ⑦ 切換開關：圓鈕 translate 越過 16px 再回到 16px
 *  ⑧ reduce：prefers-reduced-motion: reduce 下所有 .sl-* 沒有活的 transition
 *  ⑨ update 閘門：media type print（update: none）下所有 .sl-* 沒有活的 transition
 *  ⑩ 退路：@supports not (linear()) 區塊把 20 條 --sl-ease-* 全改成 var(--sl-ease-fallback)
 *  ⑪ 紅線 1：layout.css／motion.css 去註解、去 :root 區塊後沒有 cubic-bezier(、linear(、ease 關鍵字
 *  ⑫ 不捏造：原站矩陣的 3 個洞（standard／slow／gentle 的 medium-bounce）在 bundle 裡也沒有定義；例頁畫成虛框
 * 最後一行輸出 ASCII：REDS=,1,5,（負向控制讀這行）
 * 用法：node scripts/_sl-claims-2026-11-12.mjs [bundle]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = process.argv[2] || 'spring-ladder';
const BD = path.join(ROOT, 'bundles', BUNDLE);
const KIT = 'file://' + path.join(BD, 'examples', 'ui-kit.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-slc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };

const NUM = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';
const results = [];
const claim = (n, ok, detail) => { results.push({ n, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${n}  ${detail}`); };
const safe = async (n, fn) => { try { await fn(); } catch (e) { claim(n, false, 'ERROR ' + e.message.slice(0, 200)); } };

/* ── 原站 token（從 capture 讀）── */
const ocss = readFileSync(path.join(ROOT, 'captures/airbnb/styles.css'), 'utf8');
const OE = Object.fromEntries([...ocss.matchAll(/--motion-springs-([a-z0-9-]+)-easing\s*:\s*linear\(([^;}]+)\)/g)].map(m => [m[1], m[2]]));
const OD = Object.fromEntries([...ocss.matchAll(/--motion-springs-([a-z0-9-]+)-duration\s*:\s*([0-9.]+)ms/g)].map(m => [m[1], parseFloat(m[2])]));
const NAMES = Object.keys(OE).sort();
const HOLES = ['standard-medium-bounce', 'slow-medium-bounce', 'gentle-medium-bounce'];
const stops = l => { const p = l.split(',').map(s => s.trim().split(/\s+/)); return p.map((q, i) => [q[1] ? parseFloat(q[1]) / 100 : i / (p.length - 1), parseFloat(q[0])]); };
const springX = (t, w, z) => { if (z >= 1) return 1 - (1 + w * t) * Math.exp(-w * t); const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); };
const sameCurve = (a, b, tol = 1e-9) => { const x = stops(a), y = stops(b); return x.length === y.length && x.every(([p, v], i) => Math.abs(p - y[i][0]) < 1e-4 && Math.abs(v - y[i][1]) < tol); };
const peakOf = s => { let p = 0; for (const m of String(s).matchAll(/linear\(([^()]*)\)/g)) p = Math.max(p, ...stops(m[1]).map(x => x[1])); return p; };

async function load(media = {}) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { media: media.type || '', features: [{ name: 'prefers-reduced-motion', value: media.reduced ? 'reduce' : 'no-preference' }] });
  await send('Page.navigate', { url: KIT }); await sleep(900);
}
await send('Page.enable');
await load();
const tok = await ev(`(() => { const cs = getComputedStyle(document.documentElement); const o = {};
  for (const n of ${JSON.stringify([...NAMES, ...HOLES])}) o[n] = { ease: cs.getPropertyValue('--sl-ease-' + n).trim(), dur: cs.getPropertyValue('--sl-dur-' + n).trim() }; return o; })()`);
const tlin = n => { const m = (tok[n]?.ease || '').match(/^linear\((.*)\)$/s); return m ? m[1] : null; };

await safe('①', async () => {
  const bad = NAMES.filter(n => !tlin(n) || !sameCurve(tlin(n), OE[n]) || Math.abs(parseFloat(tok[n].dur) - OD[n]) > 1e-9);
  claim('①', NAMES.length === 20 && bad.length === 0, `原站 ${NAMES.length} 條；bundle 停點＋時長逐字相同 ${NAMES.length - bad.length}/${NAMES.length}` + (bad.length ? `；不同：${bad.join(',')}` : ''));
});

await safe('②', async () => {
  const fit = n => { const st = stops(tlin(n) || '0,1'); const D = parseFloat(tok[n].dur) / 1000; let best = [9, 0, 0];
    const e = (w, z) => Math.max(...st.map(([p, v]) => Math.abs(springX(p * D, w, z) - v)));
    for (let wi = 4; wi < 160; wi++) for (let zi = 40; zi <= 100; zi++) { const r = e(wi / 4, zi / 100); if (r < best[0]) best = [r, wi / 4, zi / 100]; }
    for (let k = 0; k < 3; k++) for (let dw = -25; dw <= 25; dw++) for (let dz = -10; dz <= 10; dz++) { const w = best[1] + dw / 100, z = Math.min(1, best[2] + dz / 1000); if (w <= 0) continue; const r = e(w, z); if (r < best[0]) best = [r, w, z]; }
    return best; };
  const F = Object.fromEntries(NAMES.map(n => [n, fit(n)]));
  const worst = Math.max(...NAMES.map(n => F[n][0]));
  const mono = ['snappy', 'fast', 'standard', 'slow', 'gentle'].every(s => { const zs = ['', '-small-bounce', '-medium-bounce', '-large-bounce'].map(l => s + l).filter(n => F[n]).map(n => F[n][2]); return zs.every((z, i) => i === 0 || z < zs[i - 1]); });
  claim('②', worst < 0.005 && mono, `20 條阻尼彈簧擬合最大誤差 ${worst.toFixed(4)}；每列 ζ 隨回彈單調下降 ${mono}`);
});

const MAP = [
  ['.sl-search__pick', 'inset-inline-end', 'fast-bounce'], ['.sl-search__pick', 'inset-inline-start', 'slow-bounce'],
  ['.sl-search', 'background-color', 'standard'], ['.sl-search__go', 'scale', 'snappy'],
  ['.sl-marker__price', 'inline-size', 'slow-bounce'], ['.sl-marker', 'background-color', 'standard'],
  ['.sl-switch__thumb', 'translate', 'medium-bounce'], ['.sl-switch__thumb', 'scale', 'snappy'], ['.sl-switch__track', 'background-color', 'standard'],
  ['.sl-head', 'font-size', 'fast'], ['.sl-head', 'padding-block', 'fast'],
];
await safe('③', async () => {
  const comp = await ev(`(() => ${JSON.stringify(MAP)}.map(([sel, prop, t]) => { const e = document.querySelector(sel); if (!e) return { sel, prop, t, miss: 1 };
    const cs = getComputedStyle(e); const ps = cs.transitionProperty.split(',').map(s => s.trim());
    const fs = cs.transitionTimingFunction.split(/,(?![^(]*\\))/).map(s => s.trim()); const ds = cs.transitionDuration.split(',').map(s => s.trim());
    const i = ps.indexOf(prop); return { sel, prop, t, i, f: i < 0 ? '' : fs[i % fs.length], d: i < 0 ? '' : ds[i % ds.length] }; }))()`);
  const bad = comp.filter(c => c.miss || c.i < 0 || !/^linear\(/.test(c.f) || !sameCurve(c.f.slice(7, -1), OE[c.t], 1e-5) || Math.abs(parseFloat(c.d) * 1000 - OD[c.t]) > 0.01);
  claim('③', bad.length === 0, `${MAP.length - bad.length}/${MAP.length} 個（元件,屬性）曲線＝該 token 且時長＝同名 dur` + (bad.length ? '；錯：' + bad.map(b => `${b.sel} ${b.prop}→${b.f.slice(0, 24)} ${b.d}`).join(' | ') : ''));
});

await safe('④', async () => {
  const GEO = ['inset-inline-start', 'inset-inline-end', 'left', 'right', 'translate', 'transform', 'inline-size', 'width', 'scale'];
  const rows = await ev(`(() => { const out = []; for (const e of document.querySelectorAll('[class*="sl-"]')) { const cs = getComputedStyle(e);
    const ps = cs.transitionProperty.split(',').map(s => s.trim()); const fs = cs.transitionTimingFunction.split(/,(?![^(]*\\))/).map(s => s.trim());
    ps.forEach((p, i) => out.push([(e.getAttribute('class') || '').split(' ')[0], p, fs[i % fs.length]])); } return out; })()`);
  const bouncy = rows.filter(r => peakOf(r[2]) > 1.0001);
  const badPaint = rows.filter(r => /^(opacity|color|background-color)$/.test(r[1]) && peakOf(r[2]) > 1.0001);
  const badProp = bouncy.filter(r => !GEO.includes(r[1]));
  claim('④', badPaint.length === 0 && badProp.length === 0 && bouncy.length >= 3, `回彈屬性 ${bouncy.length} 個全在幾何白名單：${[...new Set(bouncy.map(r => r[1]))].join(',')}` + (badPaint.length + badProp.length ? '；違規：' + [...badPaint, ...badProp].map(r => r[0] + ' ' + r[1]).join(',') : ''));
});

const track = (setup, read, ms) => ev(`(async () => { ${setup}; const t0 = performance.now(); const tr = []; while (performance.now() - t0 < ${ms}) { tr.push([performance.now() - t0, ...(${read})()]); await new Promise(r => setTimeout(r, 4)); } return tr; })()`);

await safe('⑤', async () => {
  await ev(`document.querySelectorAll('.sl-search__seg')[0].click()`); await sleep(1600);
  const R = `() => { const b = document.querySelector('.sl-search'); const bb = b.getBoundingClientRect(), p = document.querySelector('.sl-search__pick').getBoundingClientRect(); return [p.left - bb.left, p.right - bb.left]; }`;
  const target = await ev(`(() => { const b = document.querySelector('.sl-search').getBoundingClientRect(), s = document.querySelectorAll('.sl-search__seg')[1].getBoundingClientRect(); return [s.left - b.left, s.right - b.left]; })()`);
  const tr = await track(`document.querySelectorAll('.sl-search__seg')[1].click()`, R, 1100);
  const end = tr.at(-1);
  const moved = k => tr.find(r => Math.abs(r[k] - tr[0][k]) > 0.3)?.[0];
  const pk = k => Math.max(...tr.map(r => (r[k] - tr[0][k]) / (target[k - 1] - tr[0][k])));
  const lead = moved(1) - moved(2);
  const ok = lead >= 30 && pk(1) > 1.01 && pk(2) > 1.01 && Math.abs(end[1] - target[0]) < 0.5 && Math.abs(end[2] - target[1]) < 0.5;
  claim('⑤', ok, `右緣先動 ${lead?.toFixed(0)}ms；過衝 左 ${pk(1).toFixed(4)}／右 ${pk(2).toFixed(4)}；終點誤差 ${Math.abs(end[1] - target[0]).toFixed(2)}/${Math.abs(end[2] - target[1]).toFixed(2)}px（${tr.length} 樣本）`);
});

await safe('⑥', async () => {
  const tr = await track(`window.__m = document.querySelectorAll('.sl-marker')[0]; window.__m.setAttribute('aria-pressed','true')`, `() => [window.__m.querySelector('.sl-marker__price').getBoundingClientRect().width]`, 1300);
  const fin = tr.at(-1)[1]; const mx = Math.max(...tr.map(r => r[1]));
  claim('⑥', fin > 20 && mx > fin + 0.5, `價格寬 0 → ${fin.toFixed(1)}px，途中最大 ${mx.toFixed(2)}px（過衝 ${(mx - fin).toFixed(2)}px）`);
});

await safe('⑦', async () => {
  const tr = await track(`window.__s = document.querySelectorAll('.sl-switch')[1]; window.__s.click()`, `() => [parseFloat(getComputedStyle(window.__s.querySelector('.sl-switch__thumb')).translate) || 0]`, 900);
  const mx = Math.max(...tr.map(r => r[1])), fin = tr.at(-1)[1];
  claim('⑦', Math.abs(fin - 16) < 0.05 && mx > 16.2, `圓鈕 translate 最大 ${mx.toFixed(3)}px → 停在 ${fin.toFixed(3)}px`);
});

const liveTransitions = () => ev(`(() => { const out = []; for (const e of document.querySelectorAll('[class*="sl-"]')) { const cs = getComputedStyle(e);
  const ds = cs.transitionDuration.split(',').map(s => parseFloat(s)); const ps = cs.transitionProperty.split(',').map(s => s.trim());
  ps.forEach((p, i) => { if (p !== 'none' && (ds[i % ds.length] || 0) > 0) out.push((e.getAttribute('class') || '').split(' ')[0] + ' ' + p); }); } return out; })()`);

await safe('⑧', async () => { await load({ reduced: true }); const live = await liveTransitions(); claim('⑧', live.length === 0, `reduce 下活的 transition ${live.length} 個` + (live.length ? '：' + live.slice(0, 5).join(', ') : '')); });
await safe('⑨', async () => { await load({ type: 'print' }); const live = await liveTransitions(); claim('⑨', live.length === 0, `print（update: none）下活的 transition ${live.length} 個` + (live.length ? '：' + live.slice(0, 5).join(', ') : '')); });

const spring = readFileSync(path.join(BD, 'tokens/spring.css'), 'utf8');
await safe('⑩', async () => {
  const blk = (spring.match(/@supports not \(transition-timing-function: linear\(0, 1\)\)\s*\{([\s\S]*?)\n\}/) || [])[1] || '';
  const covered = NAMES.filter(n => new RegExp(`--sl-ease-${n}:\\s*var\\(--sl-ease-fallback\\)`).test(blk));
  claim('⑩', covered.length === NAMES.length, `@supports 退路涵蓋 ${covered.length}/${NAMES.length}`);
});

await safe('⑪', async () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/:root\s*\{[^}]*\}/g, '');
  const hits = ['components/layout.css', 'tokens/motion.css'].flatMap(f => { const t = strip(readFileSync(path.join(BD, f), 'utf8'));
    return [...t.matchAll(/cubic-bezier\(|linear\(|\b(ease|ease-in|ease-out|ease-in-out)\b(?![-\w])/g)].map(m => f.split('/')[1] + ':' + m[0]); });
  claim('⑪', hits.length === 0, `元件 CSS 手寫曲線 ${hits.length} 處` + (hits.length ? '：' + hits.join(', ') : ''));
});

await safe('⑫', async () => {
  await load();
  const defined = HOLES.filter(n => tok[n]?.ease) .concat(/--sl-(ease|dur)-(standard|slow|gentle)-medium-bounce/.test(spring) ? ['spring.css'] : []);
  const notInOrig = HOLES.filter(n => OE[n]);
  const holes = await ev(`[...document.querySelectorAll('.kit-cell--hole')].map(e => e.dataset.token).sort().join(',')`);
  claim('⑫', defined.length === 0 && notInOrig.length === 0 && holes === [...HOLES].sort().join(','), `洞：原站有定義 ${notInOrig.length}、bundle 有定義 ${defined.length}；例頁虛框 [${holes}]`);
});

const reds = results.filter(r => !r.ok).map(r => NUM.indexOf(r.n) + 1);
console.log(`\n${results.length - reds.length}/${results.length} 綠`);
console.log(`REDS=,${reds.join(',')}${reds.length ? ',' : ''}`);
kill(); process.exit(0);
