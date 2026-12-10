#!/usr/bin/env node
/* _ds-svelte-2026-11-10.mjs — silhouette-shadow 第 2 份候選實測：
 * 列出每個 computed filter 含 drop-shadow 的可見元素，與它「真正畫出輪廓」的子孫
 * （img 的 src／是否透明 PNG／webp、svg、clip-path），並截 A 原樣 / B 換 box-shadow 同參數 / C 拿掉 的像素差。
 * 用法：node scripts/_ds-svelte-2026-11-10.mjs [url]   （預設 https://api.example.com）
 * 環境：SHOT=1 存三張截圖到 /tmp/_tmp-ds-<i>-{a,b,c}.png
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-dssv-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

await send('Page.enable');
const url = process.argv[2] || 'https://api.example.com';
await send('Page.navigate', { url });
await sleep(7000);
for (let i = 1; i <= 6; i++) { await ev(`scrollTo(0, innerHeight*${i})`); await sleep(500); }
await ev('scrollTo(0,0)'); await sleep(600);

const info = await ev(`(() => {
  const out = [];
  let i = 0;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); if (!cs.filter.includes('drop-shadow')) continue;
    const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
    el.setAttribute('data-tmp-ds', i);
    const desc = [...el.querySelectorAll('img,picture source,svg,video,[style*=clip]')].slice(0, 6).map(d => {
      const dc = getComputedStyle(d); const db = d.getBoundingClientRect();
      return d.tagName.toLowerCase() + ' ' + Math.round(db.width) + 'x' + Math.round(db.height) + ' src=' + ((d.currentSrc || d.getAttribute('src') || d.getAttribute('srcset') || '') + '').slice(-70) + ' radius=' + dc.borderRadius + ' clip=' + dc.clipPath.slice(0, 60) + ' bg=' + dc.backgroundColor;
    });
    out.push({ i, tag: el.tagName.toLowerCase(), cls: (el.getAttribute('class') || '').slice(0, 60), w: Math.round(b.width), h: Math.round(b.height),
      top: Math.round(b.top + scrollY), left: Math.round(b.left), filter: cs.filter, bg: cs.backgroundColor, radius: cs.borderRadius, clip: cs.clipPath.slice(0, 80), boxShadow: cs.boxShadow,
      text: el.textContent.trim().slice(0, 60), desc,
      // 影子落在什麼底上：往上找第一個不透明底色
      plankBg: (() => { for (let p = el.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c + ' @' + (p.getAttribute('class') || p.tagName).slice(0, 40); } return 'none'; })(),
      vars: ['--dwg-feature-highlight-media-border-radius', '--dwg-feature-highlight-media-width'].map(v => v + '=' + getComputedStyle(el).getPropertyValue(v).trim()).join(' ') });
    i++;
  }
  return { title: document.title, html: document.documentElement.className, bodyBg: getComputedStyle(document.body).backgroundColor, out };
})()`);
console.log(JSON.stringify(info, null, 1));

// 像素對照
const shot = async (clip) => Buffer.from((await send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 }, captureBeyondViewport: true })).result.data, 'base64');
const diff = async (a, b) => ev(`(async () => {
  const load = s => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.src = 'data:image/png;base64,' + s; });
  const [x, y] = await Promise.all([load(${JSON.stringify(a.toString('base64'))}), load(${JSON.stringify(b.toString('base64'))})]);
  const c = new OffscreenCanvas(x.width, x.height); const g = c.getContext('2d');
  g.drawImage(x, 0, 0); const A = g.getImageData(0, 0, x.width, x.height).data;
  g.clearRect(0, 0, x.width, x.height); g.drawImage(y, 0, 0); const B = g.getImageData(0, 0, x.width, x.height).data;
  let n = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k]-B[k]) + Math.abs(A[k+1]-B[k+1]) + Math.abs(A[k+2]-B[k+2]) > 12) n++;
  return n; })()`);
for (const o of (info.out || [])) {
  const pad = 30; const clip = { x: Math.max(0, o.left - pad), y: Math.max(0, o.top - pad), width: o.w + pad * 2, height: o.h + pad * 2 };
  const sel = `[data-tmp-ds="${o.i}"]`;
  const a = await shot(clip);
  const f = o.filter.replace(/"/g, '');
  await ev(`(() => { const e = document.querySelector('${sel}'); e.style.setProperty('filter', 'none', 'important');
    const m = [...${JSON.stringify(f)}.matchAll(/drop-shadow\\((rgba?\\([^)]*\\)) ([^)]*)\\)/g)].map(x => x[2] + ' ' + x[1]).join(', ');
    e.style.setProperty('box-shadow', m, 'important'); })()`);
  await sleep(200); const b = await shot(clip);
  await ev(`(() => { const e = document.querySelector('${sel}'); e.style.setProperty('box-shadow', 'none', 'important'); })()`);
  await sleep(200); const c = await shot(clip);
  await ev(`(() => { const e = document.querySelector('${sel}'); e.style.removeProperty('box-shadow'); e.style.removeProperty('filter'); })()`);
  const ab = await diff(a, b), ac = await diff(a, c);
  console.log(`#${o.i} ${o.tag}.${o.cls} ${o.w}x${o.h}: drop vs box 差 ${ab} px；drop vs none 差 ${ac} px`);
  if (process.env.SHOT) { writeFileSync(`/tmp/_tmp-ds-${o.i}-a.png`, a); writeFileSync(`/tmp/_tmp-ds-${o.i}-b.png`, b); writeFileSync(`/tmp/_tmp-ds-${o.i}-c.png`, c); }
}
kill(); process.exit(0);
