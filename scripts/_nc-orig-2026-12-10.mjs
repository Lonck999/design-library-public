#!/usr/bin/env node
/* _nc-orig-2026-12-10.mjs — NES.css 原站游標實測：cursor-drawn 第 1 份的逐字依據
 *
 * 承 _cd-curl-2026-12-10.sh（文字層）：nes.min.css 7 條 cursor:url
 *   html { url(手套 PNG), auto }（無熱點 ⇒ 0 0）
 *   a,button／.nes-pointer／.nes-btn／.nes-radio+span／.nes-checkbox+span／.nes-select select { url(手指 PNG) 14 0, pointer }
 *   —— 文字層只證明規則存在；「文字輸入框也變成手套」「disabled 的 button 仍是手指」是推論，要量（G-7）
 *
 * 量（G-233：寫出每一項量什麼）：
 *   C  頁上每個可見元素的 computed cursor，依（tag＋type＋狀態, cursor 的種類）分組計數
 *      種類：GLOVE＝含手套 PNG 的 md5 前綴、HAND＝含手指 PNG、其他＝關鍵字原文
 *   T  文字輸入類（input text/email/password/search/number/url、textarea、[contenteditable]）逐個：computed cursor
 *   D  disabled 類（:disabled、.is-disabled、[aria-disabled=true]）逐個：computed cursor
 *   A  <a> 沒有 href 的（不是連結）：computed cursor
 *   L  radio／checkbox 的 <label>、input 本體、+span：各自 computed cursor（點得到的面積只有 span 換手指？）
 *   S  CSS.supports：cursor 用 image-set()／-webkit-image-set() 的幾種寫法（決定 2x 圖能不能用）
 * 視窗：1280×900、DPR 1
 * 正向對照（G-235 動作 1）：<html> 本身一定要量到 GLOVE、<button class=nes-btn> 一定要量到 HAND；量不到 ⇒ 分類器壞了，整份不算
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL0 = 'https://api.example.com/NES.css/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 120);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-nc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
// G-237 動作 1：例外不吞
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('evaluate 例外：' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: URL0 }); await sleep(6000); await ev('document.fonts.ready.then(() => true)');

const Q = String.raw`(() => {
  // 手套／手指 PNG 用 base64 前 60 字以後的一段當指紋（兩張開頭的 PNG 標頭相同）
  // 第一版用 regex 從 cssRules 找 html／a,button 規則取指紋，正向對照失敗（兩個都 null）⇒ 改寫死：
  // 兩張 PNG 解碼後（_cd-curl 同晚 python 解出 32×32 RGBA）IDAT 開頭不同：手套 'AAABFklEQVRYR9WX'、手指 'AAAAzElEQVRYR+2X'
  const GL = 'AAABFklEQVRYR9WX', HA = 'AAAAzElEQVRYR+2X';
  const kind = c => GL && c.includes(GL) ? 'GLOVE' + (c.match(/\)\s*([-\d. ]*),\s*([a-z-]+)\s*$/) || ['', '', ''])[2].replace(/^/, '→') : HA && c.includes(HA) ? 'HAND' + ((c.match(/\)\s*(-?\d+\s+-?\d+)/) || ['', ''])[1] ? '@' + c.match(/\)\s*(-?\d+\s+-?\d+)/)[1] : '@none') : c;
  const vis = e => e.checkVisibility ? e.checkVisibility() : true;
  const label = e => { let t = e.tagName.toLowerCase(); if (e.type && /^(input|button)$/.test(t)) t += '[' + e.type + ']'; if (e.disabled) t += ':disabled'; if (e.classList.contains('is-disabled')) t += '.is-disabled'; if (t === 'a' && !e.hasAttribute('href')) t += '(no href)'; if (e.isContentEditable && t !== 'input') t += '[contenteditable]'; return t; };
  const C = {};
  for (const e of [document.documentElement, ...document.querySelectorAll('body, body *')]) { if (e !== document.documentElement && !vis(e)) continue; const k = label(e) + ' | ' + kind(getComputedStyle(e).cursor); C[k] = (C[k] || 0) + 1; }
  const one = e => ({ el: label(e) + (e.className ? '.' + String(e.className).trim().split(/\s+/).join('.') : '') + (e.id ? '#' + e.id : ''), cursor: kind(getComputedStyle(e).cursor), vis: vis(e) });
  const T = [...document.querySelectorAll('input:not([type]), input[type=text], input[type=email], input[type=password], input[type=search], input[type=number], input[type=url], textarea, [contenteditable=""], [contenteditable=true]')].map(one);
  const D = [...document.querySelectorAll(':disabled, .is-disabled, [aria-disabled=true]')].map(one);
  const A = [...document.querySelectorAll('a:not([href])')].map(one);
  const L = [...document.querySelectorAll('label')].filter(l => l.querySelector('input[type=radio], input[type=checkbox]')).slice(0, 6).map(l => ({ label: one(l), input: one(l.querySelector('input')), span: l.querySelector('input + span') ? one(l.querySelector('input + span')) : null, inputBox: (() => { const r = l.querySelector('input').getBoundingClientRect(); return [r.width, r.height]; })(), spanBox: (() => { const s = l.querySelector('input + span'); if (!s) return null; const r = s.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })() }));
  const S = {};
  for (const v of ['url(a.png) 14 0, pointer', 'image-set(url(a.png) 1x, url(b.png) 2x) 14 0, pointer', '-webkit-image-set(url(a.png) 1x, url(b.png) 2x) 14 0, pointer', 'image-set("a.png" 1x, "b.png" 2x) 14 0, pointer', 'url(a.png), pointer', 'url(a.png)'])
    S[v] = CSS.supports('cursor', v);
  // 退回值必要性：沒有關鍵字結尾的宣告會被丟掉嗎（computed 回什麼）
  const t = document.createElement('div'); document.body.append(t);
  t.style.cursor = 'url(a.png)'; const noFallback = t.style.cursor; t.style.cursor = 'url(a.png) 14 0, pointer'; const withFb = t.style.cursor; t.remove();
  const why = [...document.querySelectorAll('p, img, h1, br, span')].filter(e => vis(e) && kind(getComputedStyle(e).cursor).startsWith('HAND')).reduce((m, e) => { const a = e.closest('a, button, .nes-btn, .nes-pointer, label, select'); const k = e.tagName.toLowerCase() + ' ⊂ ' + (a ? a.tagName.toLowerCase() + (a.className ? '.' + String(a.className).trim().split(/\s+/)[0] : '') : '（沒有可點的祖先）'); m[k] = (m[k] || 0) + 1; return m; }, {});
  return { why, GL: !!GL, HA: !!HA, htmlKind: kind(getComputedStyle(document.documentElement).cursor), btnKind: kind(getComputedStyle(document.querySelector('button.nes-btn, .nes-btn')).cursor), C, T, D, A, L, S, noFallback, withFb };
})()`;
const r = await ev(Q);
writeFileSync(new URL('../captures/nes-cursor/_nc-orig-2026-12-10.json', import.meta.url), JSON.stringify(r, null, 2));
console.log('正向對照：html =', r.htmlKind, '／.nes-btn =', r.btnKind, '（指紋找到 GL', r.GL, 'HA', r.HA, '）');
if (!r.htmlKind.startsWith('GLOVE') || !r.btnKind.startsWith('HAND')) { console.log('❌ 正向對照失敗：分類器壞了，下面的數字不算'); process.exitCode = 1; }
console.log('\nC（標籤 | 游標種類 ⇒ 個數，只列 ≥1）');
for (const [k, v] of Object.entries(r.C).sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(5), k);
console.log('\nHAND 的非互動元素在誰裡面'); for (const [k, v] of Object.entries(r.why)) console.log(String(v).padStart(5), k);
console.log('\nT 文字輸入類'); for (const x of r.T) console.log(' ', x.el, '⇒', x.cursor, x.vis ? '' : '(不可見)');
console.log('\nD disabled 類'); for (const x of r.D) console.log(' ', x.el, '⇒', x.cursor, x.vis ? '' : '(不可見)');
console.log('\nA 沒有 href 的 a'); for (const x of r.A) console.log(' ', x.el, '⇒', x.cursor);
console.log('\nL radio／checkbox 的 label'); for (const x of r.L) console.log(' ', x.label.el, '⇒', x.label.cursor, '｜input', x.input.cursor, x.inputBox, '｜span', x.span?.cursor, x.spanBox);
console.log('\nS CSS.supports(cursor, …)'); for (const [k, v] of Object.entries(r.S)) console.log(' ', v ? '✓' : '✗', k);
console.log('\n沒有退回關鍵字：style.cursor =', JSON.stringify(r.noFallback), '／有：', JSON.stringify(r.withFb));
kill();
