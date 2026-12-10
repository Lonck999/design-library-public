#!/usr/bin/env node
/* _fa-orig-2026-11-23.mjs — 量原站 apple.com/ae-ar 的方向機制（bundle edge-swap 的事實來源）
 * 輸出 captures/flip-axis/_fa-orig.json
 *  A 方向 token：html 與 #globalnav 的 computed --r-sk-*／--r-globalnav-*／--sk-dotnav-logical-factor（rtl 原狀 vs 切 ltr）
 *  B 消費端：樣式表中值含 var(--…start|end|logical-factor|safe-area-inset-…) 的宣告，依屬性名分組（規則數、頁上可見元素數）
 *  C 翻面：可見元素 computed transform matrix(-1…)／scale -1 —— 標籤、class、rect、是不是 svg 圖示
 *  D 切 ltr 後沒鏡像的頁頂葉節點：class、它的位置規則來自哪份樣式表（href 是否含 .rtl.）
 *  E 樣式表清單：每份 href、規則數、含 [dir=rtl] 的規則數、physical right: 宣告數 vs left:
 *  F 吃 logical-factor 的 @keyframes 名稱與 transform 值
 *  G 作者規則設了 unicode-bidi 的元素：class、文字、computed direction、子元素順序在畫面上的 x
 *  H 外觀：globalnav 底色／高／字、主標題字、膠囊按鈕、tile 底色
 * 🔴 G-218②：setEmulatedMedia light、印 matchMedia
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const URL_ = process.argv[2] || 'https://www.apple.com/ae-ar/';
const OUT = process.argv[3] || new URL('../captures/flip-axis/_fa-orig.json', import.meta.url).pathname;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-fa-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { __err: r.result.exceptionDetails.exception?.description }; return r.result?.result?.value; };

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url: URL_ }); await sleep(10000);

const SCAN = String.raw`(async () => {
  const out = {};
  out.dark = matchMedia('(prefers-color-scheme: dark)').matches;
  const TOKS = ['--r-sk-start','--r-sk-end','--r-sk-logical-factor','--r-sk-safe-area-inset-start','--r-sk-safe-area-inset-end','--r-globalnav-start','--r-globalnav-end','--r-globalnav-logical-factor','--sk-dotnav-logical-factor','--r-localnav-start','--r-localnav-end'];
  const gn = document.getElementById('globalnav');
  const readTok = () => { const o = {}; for (const el of [['html', document.documentElement], ['globalnav', gn]]) { if (!el[1]) continue; const cs = getComputedStyle(el[1]); o[el[0]] = Object.fromEntries(TOKS.map(t => [t, cs.getPropertyValue(t).trim()]).filter(x => x[1])); } return o; };
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const desc = el => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : (el.className?.baseVal ? '.' + el.className.baseVal.split(/\s+/).slice(0,2).join('.') : ''))).slice(0, 90);
  out.A_rtl = readTok();
  // B / E / F
  const sheets = []; const consumers = {}; const kf = [];
  const CONS = /var\(--[a-z0-9-]*(?:-start|-end|logical-factor|safe-area-inset-(?:start|end))[a-z0-9-]*/i;
  for (const s of document.styleSheets) {
    let rules; try { rules = s.cssRules; } catch { sheets.push({ href: s.href, blocked: true }); continue; }
    const info = { href: (s.href || 'inline').replace(location.origin, ''), rules: 0, dirRules: 0, right: 0, left: 0, insetStart: 0, insetEnd: 0, marginInline: 0 };
    const walk = rs => { for (const r of rs) {
      if (r.type === 7) { const t = [...r.cssRules].map(k => k.style.cssText).join(' '); if (/logical-factor/.test(t)) kf.push({ name: r.name, sheet: info.href, frames: [...r.cssRules].map(k => k.keyText + ' ' + k.style.cssText).slice(0, 3) }); continue; }
      if (r.style) { info.rules++; const sel = r.selectorText || ''; const t = r.style.cssText;
        if (/\[dir|:dir\(/.test(sel)) info.dirRules++;
        if (/(^|; )right:/.test(t)) info.right++; if (/(^|; )left:/.test(t)) info.left++;
        if (/(margin|padding|inset)-inline/.test(t)) info.marginInline++;
        for (let i = 0; i < r.style.length; i++) { const p = r.style[i]; const v = r.style.getPropertyValue(p);
          if (CONS.test(v) && !p.startsWith('--')) { const c = consumers[p] ||= { rules: 0, sels: [], vals: new Set() }; c.rules++; if (c.sels.length < 40) c.sels.push(sel); if (c.vals.size < 4) c.vals.add(v.trim().slice(0, 70)); } } }
      if (r.cssRules) walk(r.cssRules); } };
    walk(rules); sheets.push(info);
  }
  out.E_sheets = sheets;
  out.F_keyframes = kf;
  out.B_consumers = Object.fromEntries(Object.entries(consumers).map(([p, c]) => { const seen = new Set(); for (const s of c.sels) { try { for (const el of document.querySelectorAll(s)) if (vis(el)) seen.add(el); } catch {} } return [p, { rules: c.rules, visible: seen.size, vals: [...c.vals], ex: [...seen].slice(0, 3).map(desc) }]; }));
  // C
  out.C_flip = [...document.body.querySelectorAll('*')].filter(vis).filter(el => { const cs = getComputedStyle(el); return /^matrix\(-1,/.test(cs.transform) || /^-1( |$)/.test(cs.scale); }).map(el => { const r = el.getBoundingClientRect(); return { el: desc(el), svg: el.tagName.toLowerCase() === 'svg' || !!el.querySelector('svg'), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), label: (el.closest('[aria-label]')?.getAttribute('aria-label') || '').slice(0, 40) }; });
  // G
  out.G_bidi = [];
  for (const el of document.body.querySelectorAll('.icon-wrapper, .ac-gf-icon-wrapper')) { if (!vis(el)) continue; const cs = getComputedStyle(el); const kids = [...el.children].map(k => { const r = k.getBoundingClientRect(); return { el: desc(k), x: Math.round(r.left), w: Math.round(r.width), bidi: getComputedStyle(k).unicodeBidi, txt: k.textContent.trim().slice(0, 30), after: getComputedStyle(k, '::after').content.slice(0, 12) }; }); const own = el.getBoundingClientRect(); out.G_bidi.push({ el: desc(el), bidi: cs.unicodeBidi, dir: cs.direction, x: Math.round(own.left), w: Math.round(own.width), after: getComputedStyle(el, '::after').content.slice(0, 12), kids }); if (out.G_bidi.length >= 8) break; }
  // 帶 chevron 的連結（非 icon-wrapper 寫法）
  out.G_links = [...document.querySelectorAll('a')].filter(vis).filter(a => /icon|chevron|more/i.test(a.className)).slice(0, 6).map(a => { const af = getComputedStyle(a, '::after'); return { el: desc(a), txt: a.textContent.trim().slice(0, 30), after: af.content.slice(0, 10), afterFont: af.fontFamily.slice(0, 30), afterTransform: af.transform, dir: getComputedStyle(a).direction }; });
  // H
  const pick = (sel, props) => { const el = document.querySelector(sel); if (!el) return null; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { sel, ...Object.fromEntries(props.map(p => [p, cs.getPropertyValue(p)])), w: Math.round(r.width), h: Math.round(r.height) }; };
  out.H = {
    globalnav: pick('#globalnav', ['background-color', 'color', 'height', 'backdrop-filter']),
    gnLink: pick('#globalnav .globalnav-link', ['color', 'font-size', 'font-family', 'letter-spacing', 'padding-inline-start', 'padding-inline-end']),
    h2: pick('main h2', ['color', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'font-family']),
    h3: pick('main h3', ['color', 'font-size', 'font-weight', 'line-height', 'font-family']),
    p: pick('main p', ['color', 'font-size', 'font-weight', 'line-height', 'font-family']),
    pill: pick('main .button', ['background-color', 'color', 'border-radius', 'padding', 'font-size', 'min-width', 'border']),
    pill2: pick('main .button-secondary, main .button.button-secondary', ['background-color', 'color', 'border-radius', 'padding', 'border', 'font-size']),
    tile: pick('main .tile, main [class*=tile]', ['background-color', 'border-radius']),
    footer: pick('#ac-globalfooter', ['background-color', 'color', 'font-size']),
    body: pick('body', ['background-color', 'color', 'font-family', 'font-size', 'line-height', 'direction']),
  };
  out.htmlLang = document.documentElement.lang; out.htmlDir = document.documentElement.dir; out.gnDir = gn?.getAttribute('dir');
  // D：切 ltr
  const W = document.documentElement.clientWidth;
  const leaves = [...document.body.querySelectorAll('*')].filter(el => !el.children.length && vis(el)).filter(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= 120 && r.width < W * 0.6; }).slice(0, 60);
  const before = leaves.map(el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top]; });
  const dirEls = [...document.querySelectorAll('[dir]')].map(el => [el, el.getAttribute('dir')]);
  for (const [el, d] of dirEls) if (d === 'rtl') el.setAttribute('dir', 'ltr');
  await new Promise(r => setTimeout(r, 400));
  out.A_ltr = readTok();
  out.D_notMirrored = []; let mir = 0;
  leaves.forEach((el, i) => { const r = el.getBoundingClientRect(); const c = r.left + r.width / 2; if (Math.abs(c - (W - before[i][0])) <= 3) { mir++; return; } out.D_notMirrored.push({ el: desc(el), path: desc(el.parentElement) + ' < ' + desc(el.parentElement?.parentElement || el), txt: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24), rtlX: Math.round(before[i][0]), ltrX: Math.round(c), mirrorWould: Math.round(W - before[i][0]), y: Math.round(before[i][1]) }); });
  out.D_ratio = +(mir / leaves.length).toFixed(2); out.D_leaves = leaves.length;
  for (const [el, d] of dirEls) el.setAttribute('dir', d);
  return out;
})()`;
const r = await ev(SCAN);
writeFileSync(OUT, JSON.stringify(r, null, 2));
console.log(JSON.stringify(r, null, 1).slice(0, 200));
console.log('→', OUT);
kill();
