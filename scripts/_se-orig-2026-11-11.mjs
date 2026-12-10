#!/usr/bin/env node
/* _se-orig-2026-11-11.mjs — clerk.com 原站線上實測（spring-eased 第 1 份 settle-curve 的依據）
 *   ① 按壓 Copy prompt：逐幀取樣 --prompt-press 那顆膠囊的 computed scale，看有沒有真的過衝（>1 或 <按下值）
 *   ② 點擊後：泡泡堆疊的 translate 逐幀取樣（是否越過終點再回落）
 *   ③ prefers-reduced-motion: reduce 下，同一批元素的 transition-duration
 *   ④ 頁面上所有可見 linear() 多停點的元素：transition-property 分佈（哪些屬性拿到彈簧）
 * 輸出最後一行 ASCII：RESULT press_peak=… press_min=… bubble_over=… rm_dur=… props=…
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-seo-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT','SIGTERM','SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };
await send('Page.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url: 'https://api.example.com/' }); await sleep(7000);

const btn = await ev(`(() => { const b = document.querySelector('button[aria-label="Copy prompt"]'); if (!b) return null; b.scrollIntoView({block:'center'}); const r = b.getBoundingClientRect(); return { x: r.x + r.width - 40, y: r.y + r.height/2 }; })()`);
if (!btn) { console.log('找不到 Copy prompt'); console.log('RESULT error=nobutton'); kill(); process.exit(2); }
await sleep(500);
const b2 = await ev(`(() => { const b = document.querySelector('button[aria-label="Copy prompt"]'); const r = b.getBoundingClientRect(); return { x: r.x + r.width - 40, y: r.y + r.height/2 }; })()`);
// 取樣器：rAF 逐幀記錄 press 膠囊 scale 與 6 顆泡泡的 translate
await ev(`window.__s = []; (() => { const press = document.querySelector('[style*="--prompt-press"]'); const bub = [...document.querySelectorAll('span.size-\\\\(--bubble\\\\)')];
  const t0 = performance.now(); const tick = () => { const cs = getComputedStyle(press);
    __s.push({ t: Math.round(performance.now() - t0), sc: cs.scale, pv: cs.getPropertyValue('--prompt-press'), bt: bub.map(b => new DOMMatrix(getComputedStyle(b).transform === 'none' ? undefined : getComputedStyle(b).transform).m41 + '|' + getComputedStyle(b).translate) });
    if (performance.now() - t0 < 2200) setTimeout(tick, 8); }; tick(); })()`);
await sleep(100);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b2.x, y: b2.y });
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: b2.x, y: b2.y, button: 'left', clickCount: 1 });
await sleep(500);
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b2.x, y: b2.y, button: 'left', clickCount: 1 });
await sleep(1900);
const s = await ev('__s');
const pv = s.map(f => parseFloat(f.pv)).filter(n => !isNaN(n));
const sc = s.map(f => parseFloat(f.sc)).filter(n => !isNaN(n));
console.log(`① 取樣 ${s.length} 幀；--prompt-press 值域 ${Math.min(...pv).toFixed(4)} .. ${Math.max(...pv).toFixed(4)}；computed scale 值域 ${sc.length ? Math.min(...sc).toFixed(4) + ' .. ' + Math.max(...sc).toFixed(4) : 'n/a'}`);
const seq = []; let last = null; for (const f of s) { const v = (+f.pv).toFixed(3); if (v !== last) { seq.push(f.t + 'ms:' + v); last = v; } }
console.log('   --prompt-press 變化序列：' + seq.slice(0, 40).join(' '));
const bseq = []; let lb = null; for (const f of s) { const v = f.bt.map(x => x.split('|')[1]).join(','); if (v !== lb) { bseq.push(f.t + 'ms:[' + v + ']'); lb = v; } }
console.log('② 泡泡 translate 變化（前 12 筆）：'); for (const x of bseq.slice(0, 12)) console.log('   ' + x.slice(0, 200));
const after = await ev(`(() => { const l = document.querySelector('button[aria-label="Copy prompt"]'); return l ? l.textContent.trim().slice(0, 60) : null; })()`);
console.log('   點擊後按鈕文字：' + after);

// ④ 屬性分佈
const props = await ev(`(() => { const m = {}; for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); const tf = cs.transitionTimingFunction; if (!/linear\\(/.test(tf)) continue;
  const ps = cs.transitionProperty.split(',').map(s => s.trim()); const fs = tf.split(/,(?![^(]*\\))/).map(s => s.trim());
  ps.forEach((p, i) => { const f = fs[i % fs.length] || ''; const n = (f.match(/,/g) || []).length; if (n >= 2) { const peak = Math.max(...(f.match(/linear\\((.*)\\)/)[1].split(',').map(x => parseFloat(x)))); m[p] = m[p] || { n: 0, over: 0 }; m[p].n++; if (peak > 1.01) m[p].over++; } }); } return m; })()`);
console.log('④ 拿到多停點 linear() 的屬性：' + JSON.stringify(props));

// ③ reduced motion
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }] });
await sleep(400);
console.log('   matchMedia(reduce)=' + await ev(`matchMedia('(prefers-reduced-motion: reduce)').matches`) + '；bar 元素 transition-property=' + await ev(`getComputedStyle(document.querySelector('[style*="--bar-w"]')).transitionProperty + ' / ' + getComputedStyle(document.querySelector('[style*="--bar-w"]')).transitionDuration`));
const rm = await ev(`(() => { const out = []; for (const el of document.querySelectorAll('[style*="linear("]')) { const cs = getComputedStyle(el); out.push(cs.transitionProperty === 'none' || parseFloat(cs.transitionDuration) === 0 ? 'off' : 'ON:' + cs.transitionProperty.slice(0, 30)); } return out; })()`);
const rmSet = [...new Set(rm)];
console.log(`③ reduce 下帶 inline linear() 的 ${rm.length} 個元素，transition 狀態：${rmSet.join(' / ')}（off＝property none 或 duration 0）`);
const pk = Math.max(...pv), mn = Math.min(...pv);
console.log(`RESULT press_peak=${pk.toFixed(4)} press_min=${mn.toFixed(4)} frames=${s.length} rm_dur=${rmSet.join('/')} props=${Object.keys(props).join('/')}`);
kill(); process.exit(0);
