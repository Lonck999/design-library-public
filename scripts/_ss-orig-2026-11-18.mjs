#!/usr/bin/env node
/* _ss-orig-2026-11-18.mjs — TDesign mobile（device-hairline 第 2 份來源）的偽元素髮絲線，在 1／2／3 倍螢幕上**畫出來**是幾排裝置像素、多深。
 *
 * 🔴 DPR 用 Chrome 啟動旗標 --force-device-scale-factor（G-216：CDP emulation 不影響邊框進位）。
 * 🔴 截圖 captureBeyondViewport:false，先 scrollIntoView（G-215）；clip 不用，整張視窗截圖再用視窗座標 × DPR 取像素（G-214）。
 * 量：
 *   A 原站：form 頁第一條可見的 `.t-cell::after`／`.t-form__item::after`（1px border ＋ scaleY(.5)）中央那一欄，線附近逐排像素
 *   B 同頁注入對照（同色 #e7e7e7 on #fff，與原站同一個 stacking）：
 *       b1 原站 hack 複製一份（1px border ＋ scaleY(.5)，origin 中心）
 *       b2 border-bottom: .5px（字面值）
 *       b3 偽元素 1px ＋ scaleY(1/DPR)（本份要做的 token 版）
 *     起點各放 +0／.25／.5／.75 四個小數位置（G-216③）
 *   C 原站有沒有任何 resolution／pixel-ratio media query（hack 是否看 DPR）
 * 用法：DSF=1|2|3 node scripts/_ss-orig-2026-11-18.mjs   → captures/tdesign-hairline/_ss-orig-<DSF>.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DSF = +(process.env.DSF || '2');
const URL = 'https://api.example.com/mobile-vue/mobile.html#/form';
const port = 9400 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ssorig-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--force-device-scale-factor=${DSF}`, '--headless=new', '--no-first-run', '--window-size=420,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws; for (let i = 0; i < 60 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!ws) await sleep(250); }
const sock = new WebSocket(ws); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map(); sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ result: { timeout: method } }); } }, 20000); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: URL }); await sleep(7000);

const info = await ev(`(() => {
  let mq = 0; const walk = rs => { for (const r of rs) { if (r.conditionText && /resolution|pixel-ratio/.test(r.conditionText)) mq++; if (r.cssRules) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch {} }
  const el = [...document.querySelectorAll('.t-form__item, .t-cell')].find(e => { const p = getComputedStyle(e, '::after'); const r = e.getBoundingClientRect(); return p.content !== 'none' && /matrix/.test(p.transform) && r.height > 20; });
  el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect(); const p = getComputedStyle(el, '::after');
  return { dpr: devicePixelRatio, mq, cls: el.className, bottom: r.bottom, left: r.left, width: r.width, pBorder: p.borderBottomWidth + ' ' + p.borderBottomStyle + ' ' + p.borderBottomColor, pT: p.transform, pOrigin: p.transformOrigin, pLeft: p.left, pH: p.height, bg: getComputedStyle(el).backgroundColor };
})()`);

// 注入對照：固定在視窗右下（不影響原站版面）
await ev(`(() => { const d = devicePixelRatio; const box = document.createElement('div'); box.id = 'ssprobe';
  box.style.cssText = 'position:fixed;left:0;top:500px;width:420px;height:300px;background:#fff;z-index:99999';
  const css = document.createElement('style'); css.textContent = '#ssprobe i{position:absolute;display:block;width:80px;height:20px}#ssprobe i::after{content:"";position:absolute;left:0;right:0;bottom:0;box-sizing:border-box}' +
   '#ssprobe .b1::after{height:1px;border-bottom:1px solid #e7e7e7;transform:scaleY(.5)}' +
   '#ssprobe .b2{border-bottom:.5px solid #e7e7e7;box-sizing:border-box}#ssprobe .b2::after{display:none}' +
   '#ssprobe .b3::after{height:1px;border-bottom:1px solid #e7e7e7;transform:scaleY(' + (1 / d) + ');transform-origin:0 100%}';
  document.head.append(css);
  [0, .25, .5, .75].forEach((o, i) => ['b1', 'b2', 'b3'].forEach((k, j) => { const e = document.createElement('i'); e.className = k; e.style.left = (20 + j * 120) + 'px'; e.style.top = (20 + i * 60 + o) + 'px'; box.append(e); }));
  document.body.append(box); return true; })()`);
await sleep(400);
const shot = (await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).result.data;
const px = await ev(`new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const D = ${DSF}; const col = (xCss, yCss, n) => { const x = Math.round(xCss * D), y0 = Math.floor(yCss * D) - 2; const out = []; for (let y = y0; y < y0 + n; y++) out.push(g.getImageData(x, y, 1, 1).data[0]); return out; };
  const I = ${JSON.stringify(info)};
  const orig = col(I.left + I.width / 2, I.bottom - 1, D * 2 + 4);
  const probes = {}; const boxTop = 500;
  [0, .25, .5, .75].forEach((o, i) => ['b1', 'b2', 'b3'].forEach((k, j) => { probes[k + '@+' + o] = col(20 + j * 120 + 40, boxTop + 20 + i * 60 + o + 20 - 1, D * 2 + 4); }));
  res({ orig, probes }); }; im.src = 'data:image/png;base64,${shot}'; })`);

// D 圓角框型（200% 盒＋scale(.5)＋radius×2）：button 頁第一顆 outline 按鈕 ::after 頂邊中央
await send('Page.navigate', { url: URL.replace('#/form', '#/button') }); await sleep(6000);
const ring = await ev(`(() => { const el = [...document.querySelectorAll('.t-button--outline')].find(e => { const r = e.getBoundingClientRect(); return r.width > 40 && getComputedStyle(e, '::after').borderTopWidth !== '0px'; });
  if (!el) return null; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const p = getComputedStyle(el, '::after');
  return { cls: el.className.slice(0, 60), top: r.top, left: r.left, width: r.width, height: r.height, pW: p.width, pH: p.height, pT: p.transform, pOrigin: p.transformOrigin, pBorder: p.borderTopWidth + ' ' + p.borderTopColor, pRadius: p.borderTopLeftRadius, radius: getComputedStyle(el).borderTopLeftRadius, bg: getComputedStyle(el).backgroundColor }; })()`);
let ringPx = null;
if (ring) { await sleep(300); const s2 = (await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).result.data;
  ringPx = await ev(`new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const D = ${DSF}; const x = Math.round((${ring.left} + ${ring.width} / 2) * D), y0 = Math.floor(${ring.top} * D) - 2; const out = []; for (let y = y0; y < y0 + D * 2 + 4; y++) { const d = g.getImageData(x, y, 1, 1).data; out.push(d[0] + '/' + d[2]); } res(out); }; im.src = 'data:image/png;base64,${s2}'; })`); }

// 每條「線」的摘要：比 250 暗的排數、最暗值
const sum = a => { const dark = a.filter(v => v < 250); return { rows: dark.length, min: Math.min(...a), raw: a.join(' ') }; };
const out = { dsf: DSF, url: URL, measuredAt: new Date().toISOString(), info, orig: sum(px.orig), probes: Object.fromEntries(Object.entries(px.probes).map(([k, v]) => [k, sum(v)])), ring, ringPx };
if (ring) console.log(`  圓角框 ${ring.cls} ::after ${ring.pW}×${ring.pH} T=${ring.pT} origin=${ring.pOrigin} border=${ring.pBorder} radius ${ring.pRadius}（元素 ${ring.radius}）\n    頂邊 R/B：${ringPx.join(' ')}`); else console.log('  圓角框：button 頁找不到有 ::after 邊框的 outline 按鈕');
writeFileSync(`captures/tdesign-hairline/_ss-orig-${DSF}.json`, JSON.stringify(out, null, 2));
console.log(`DSF=${DSF} dpr=${info.dpr} mq=${info.mq} el=${info.cls.slice(0, 40)} ::after ${info.pBorder} T=${info.pT} origin=${info.pOrigin} left=${info.pLeft}`);
console.log(`  原站線：暗排 ${out.orig.rows}  最暗 ${out.orig.min}   [${out.orig.raw}]`);
for (const [k, v] of Object.entries(out.probes)) console.log(`  ${k.padEnd(10)} 暗排 ${v.rows}  最暗 ${v.min}   [${v.raw}]`);
process.exit(0);
