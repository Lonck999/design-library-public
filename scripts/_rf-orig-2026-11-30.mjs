#!/usr/bin/env node
/* _rf-orig-2026-11-30.mjs — 原站 theme-ritual-demo.myshopify.com 取景量測（focal-framed 第 1 份 ritual-focal 的依據）
 *
 * 原站是 app shell：html/body overflow:hidden、捲動在 .page-wrapper（_rf-diag 量到 900/3534）⇒ capture 的 full.png 只有一屏、
 *   lazy 圖在 page-wrapper 沒捲過不會載 ⇒ 本支先捲 .page-wrapper 再量。
 * 每個寬度（1440／1024／750／749／390）量每張 object-fit:cover 的可見圖：
 *   sec（section 類別）cls frame(w×h) nat(原圖比) pos(computed object-position) src（inline object-position／--focal-point／class）
 *   frameAR 由誰決定（img 或父層 computed aspect-ratio）
 *   fx,fy = 焦點落在框內的位置（0～1；object-position 百分比的定義＝圖的 p% 對齊框的 p% ⇒ 焦點永遠在框內）
 *   cx,cy = 假如改成 center：同一個焦點落在框的哪裡（<0 或 >1 ＝被裁出框外）
 * layered-slideshow：依序點每一個 tab，量三張圖的框寬高與焦點落點（主動面板寬 = 100cqi − 非主動 tab 寬）
 * 輸出 captures/ritual-focal/_rf-orig.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9500 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-rfo-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1440,900', '--hide-scrollbars'], { stdio: 'ignore' });
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'https://api.example.com/' });
await sleep(8000);
const SCROLL = `(async () => { const w = document.querySelector('.page-wrapper') || document.scrollingElement; for (let y = 0; y < w.scrollHeight; y += 500) { w.scrollTop = y; await new Promise(r => setTimeout(r, 200)); } w.scrollTop = 0; document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); await new Promise(r => setTimeout(r, 1500)); return w.scrollHeight; })()`;
const MEASURE = String.raw`(() => {
  const pct = (s, i) => { const p = s.split(' ')[i]; return p && p.endsWith('%') ? parseFloat(p) / 100 : (p === 'left' || p === 'top') ? 0 : (p === 'right' || p === 'bottom') ? 1 : 0.5; };
  const out = [];
  for (const el of document.querySelectorAll('img, video')) {
    const cs = getComputedStyle(el); if (cs.objectFit !== 'cover') continue;
    const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) continue;
    const nw = el.naturalWidth || el.videoWidth, nh = el.naturalHeight || el.videoHeight; if (!nw || !nh) continue;
    const st = el.getAttribute('style') || '';
    const fp = (st.match(/--focal-point:\s*([^;]+)/) || [])[1]?.trim();
    const op = (st.match(/object-position:\s*([^;]+)/) || [])[1]?.trim();
    const pos = cs.objectPosition;
    const sec = el.closest('.shopify-section')?.className.match(/[\w-]+-section|section[\w-]*/)?.[0] || '';
    const host = el.closest('[class*="__"]');
    const p = el.parentElement; const pcs = getComputedStyle(p);
    // 焦點＝原圖上的點：有 inline 值用它，否則 center
    const focal = op || fp || '50% 50%';
    const fxI = pct(focal, 0), fyI = pct(focal, 1);
    const s = Math.max(r.width / nw, r.height / nh), ow = nw * s - r.width, oh = nh * s - r.height;
    const land = (px, py) => [(fxI * nw * s - ow * px) / r.width, (fyI * nh * s - oh * py) / r.height];
    const [fx, fy] = land(pct(pos, 0), pct(pos, 1));
    const [cx, cy] = land(0.5, 0.5);
    out.push({ sec, cls: (el.className || '').toString().trim().split(/\s+/)[0], host: host ? (host.className.toString().match(/[\w-]+__[\w-]+/) || [''])[0] : '',
      w: Math.round(r.width), h: Math.round(r.height), ar: +(r.width / r.height).toFixed(3), nat: +(nw / nh).toFixed(3),
      pos, src: op ? 'inline-object-position' : fp ? 'inline--focal-point' : 'class', focal,
      imgAR: cs.aspectRatio, parentAR: pcs.aspectRatio, ratioVar: getComputedStyle(el).getPropertyValue('--ratio').trim(),
      fx: +fx.toFixed(3), fy: +fy.toFixed(3), cx: +cx.toFixed(3), cy: +cy.toFixed(3) });
  }
  return out;
})()`;
const LAYERED = String.raw`(async () => {
  const c = document.querySelector('.layered-slideshow__container'); if (!c) return null;
  const tabs = [...c.querySelectorAll('.layered-slideshow__tablist button')];
  const res = [];
  for (let t = 0; t < tabs.length; t++) {
    tabs[t].click(); await new Promise(r => setTimeout(r, 900));
    const panels = [...c.querySelectorAll('.layered-slideshow__panel')].map((pn, i) => {
      const pc = pn.querySelector('.layered-slideshow__panel-content'); const img = pn.querySelector('img');
      const pr = pn.getBoundingClientRect(), cr = pc.getBoundingClientRect(), ir = img?.getBoundingClientRect();
      return { i, inert: pn.hasAttribute('inert'), panelW: Math.round(pr.width), panelH: Math.round(pr.height), contentW: Math.round(cr.width), contentH: Math.round(cr.height),
        imgW: ir && Math.round(ir.width), imgH: ir && Math.round(ir.height), visibleW: Math.round(Math.max(0, Math.min(pr.right, cr.right) - Math.max(pr.left, cr.left))), pos: img && getComputedStyle(img).objectPosition };
    });
    res.push({ active: t, activeTab: getComputedStyle(c.querySelector('.layered-slideshow__panels')).gridTemplateColumns + ' | rows ' + getComputedStyle(c.querySelector('.layered-slideshow__panels')).gridTemplateRows, panels });
  }
  tabs[0]?.click();
  return { total: tabs.length, cvars: ['--button-width', '--inactive-tabs-width', '--active-panel-width', '--radius', '--button-height', '--active-panel-height'].map(v => v + '=' + getComputedStyle(c).getPropertyValue(v).trim()), res };
})()`;
const out = { url: 'https://api.example.com/', at: new Date().toISOString(), widths: {} };
for (const [w, h, mobile] of [[1440, 900, false], [1024, 800, false], [750, 900, false], [749, 900, false], [390, 844, true]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await sleep(1200);
  const sh = await ev(SCROLL);
  const imgs = await ev(MEASURE);
  const layered = await ev(LAYERED);
  out.widths[w] = { scrollH: sh, imgs, layered };
  console.log(`== ${w}  page-wrapper scrollH=${sh}  cover imgs=${imgs.length}`);
  for (const i of imgs) if (i.src !== 'class' || Math.abs(i.ar / i.nat - 1) > 0.08) console.log(`   ${i.host.padEnd(34)} ${String(i.w + '×' + i.h).padEnd(10)} ar=${i.ar} nat=${i.nat} pos=${i.pos.padEnd(18)} ${i.src.padEnd(22)} 焦點落點 (${i.fx},${i.fy}) 置中時 (${i.cx},${i.cy}) imgAR=${i.imgAR} parentAR=${i.parentAR}`);
  if (layered) { console.log('   layered', layered.cvars.join(' ')); for (const r of layered.res) console.log(`     active=${r.active} ${r.activeTab} ｜ ` + r.panels.map(p => `#${p.i}${p.inert ? '' : '*'} panel ${p.panelW}×${p.panelH} content ${p.contentW}×${p.contentH} 可見寬 ${p.visibleW}`).join(' ； ')); }
}
writeFileSync('captures/ritual-focal/_rf-orig.json', JSON.stringify(out, null, 1));
kill(); process.exit(0);
