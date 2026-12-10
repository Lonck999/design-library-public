#!/usr/bin/env node
/* _cm-live-2026-11-05.mjs — clone-mark 原站線上實測（polypane.app）
 * 量：跨行連結／漸層字每個片段的 rect、每段左右 padding 是否都在（clone 的定義）、
 *     同一元素改成 slice 後的差異（在原站上當場切換，量同一個元素）。
 * 用法：node scripts/_cm-live-2026-11-05.mjs [url]   W=390
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL0 = process.argv[2] || 'https://api.example.com/';
const W = Number(process.env.W || 390);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'cmlive-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--no-default-browser-check', `--window-size=${W},900`, '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });
let u; for (let i = 0; i < 100; i++) { try { u = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; break; } catch { await new Promise(r => setTimeout(r, 250)); } }
const s = new WebSocket(u); await new Promise(r => s.onopen = r);
let id = 0; const P = new Map(); s.onmessage = e => { const m = JSON.parse(e.data); if (P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; P.set(i, r); s.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 }, sessionId);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, sessionId);
await send('Page.navigate', { url: URL0 }, sessionId);
await new Promise(r => setTimeout(r, 7000));
const EXPR = `(() => {
  const out = { links: [], punch: [] };
  const frag = (el) => [...el.getClientRects()].map(r => ({ x: +r.x.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }));
  const textW = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return [...rg.getClientRects()].map(r => +r.width.toFixed(1)); };
  for (const a of document.querySelectorAll('a')) {
    const cs = getComputedStyle(a); if (cs.display !== 'inline' || a.getClientRects().length < 2) continue;
    const clone = frag(a);
    a.style.setProperty('box-decoration-break', 'slice'); a.style.setProperty('-webkit-box-decoration-break', 'slice');
    const slice = frag(a);
    a.style.removeProperty('box-decoration-break'); a.style.removeProperty('-webkit-box-decoration-break');
    out.links.push({ txt: a.textContent.trim().slice(0, 50), bdb: cs.boxDecorationBreak || cs.webkitBoxDecorationBreak, bg: cs.backgroundImage.slice(0, 60), bgSize: cs.backgroundSize, bgPos: cs.backgroundPosition, pad: cs.padding, margin: cs.margin, fw: cs.fontWeight, trans: cs.transition, clone, slice });
    if (out.links.length >= 4) break;
  }
  for (const el of document.querySelectorAll('[class*="punchout"], h2 b, h2 strong')) {
    const cs = getComputedStyle(el); if (cs.display !== 'inline') continue;
    out.punch.push({ cls: String(el.className).slice(0, 50), txt: el.textContent.trim().slice(0, 40), rects: el.getClientRects().length, bdb: cs.boxDecorationBreak || cs.webkitBoxDecorationBreak, bgImg: cs.backgroundImage.slice(0, 80), clip: cs.backgroundClip || cs.webkitBackgroundClip, fill: cs.webkitTextFillColor, ws: cs.whiteSpace, fw: cs.fontWeight, fs: cs.fontSize });
  }
  const b = getComputedStyle(document.body);
  out.body = { bg: b.backgroundColor, color: b.color, ff: b.fontFamily.slice(0, 30), fs: b.fontSize, lh: b.lineHeight };
  const h1 = document.querySelector('h1'); const h = getComputedStyle(h1);
  out.h1 = { color: h.color, fs: h.fontSize, fw: h.fontWeight, lh: h.lineHeight, ls: h.letterSpacing };
  const p = document.querySelector('main p') || document.querySelector('p'); const pc = getComputedStyle(p);
  out.p = { color: pc.color, fs: pc.fontSize, lh: pc.lineHeight };
  return JSON.stringify(out);
})()`;
const r = await send('Runtime.evaluate', { expression: EXPR, returnByValue: true }, sessionId);
console.log(JSON.stringify(JSON.parse(r.result.result.value), null, 1));
kill(); process.exit(0);
