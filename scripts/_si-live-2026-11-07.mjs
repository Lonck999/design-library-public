#!/usr/bin/env node
/* _si-live-2026-11-07.mjs — stroke-ink 原站（lucide.dev）線上實測
 *   ① 首頁哪些筆畫的線寬由 CSS 決定（屬性被蓋掉），按 class 分組
 *   ② customizer 的三個變數：改 --customize-strokeWidth／size、切 html.non-scaling-stroke
 *      量 .lucide-icon.customizable 的 computed stroke-width 與「螢幕上的線寬」＝ sw × (渲染寬 / viewBox 寬)
 *   ③ 圖示色：computed stroke 是否＝computed color（currentColor 跟字）；prefers dark/light 兩輪
 * 用法：node scripts/_si-live-2026-11-07.mjs [url]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const URL = process.argv[2] || 'https://api.example.com/';
const profile = mkdtempSync(path.join(os.tmpdir(), 'silive-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--no-default-browser-check', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function ws() { for (let i = 0; i < 100; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); return (await r.json()).webSocketDebuggerUrl; } catch { await new Promise(r => setTimeout(r, 250)); } } throw new Error('Chrome 沒起來'); }

const EVAL = `(async () => {
  const out = {};
  const attrOn = (el, a, root) => { for (let n = el; n; n = n.parentElement) { if (n.hasAttribute?.(a)) return n.getAttribute(a); if (n === root) break; } return null; };
  const groups = {};
  for (const s of document.querySelectorAll('body svg')) {
    const r = s.getBoundingClientRect(); if (!r.width) continue;
    for (const el of s.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')) {
      const cs = getComputedStyle(el); if (cs.stroke === 'none') continue;
      const a = attrOn(el, 'stroke-width', s);
      const css = a === null ? cs.strokeWidth !== '1px' : parseFloat(a) !== parseFloat(cs.strokeWidth);
      if (!css) continue;
      const key = (s.getAttribute('class') || '(none)').split(/\\s+/).filter(c => !/^lucide-[a-z0-9-]+$/.test(c) || c === 'lucide-icon').join('.') + ' attr=' + a + ' css=' + cs.strokeWidth + ' vb=' + (s.viewBox?.baseVal?.width) + ' w=' + Math.round(r.width) + ' ve=' + cs.vectorEffect;
      groups[key] = (groups[key] || 0) + 1;
    }
  }
  out.groups = groups;
  const ic = document.querySelector('.lucide-icon.customizable');
  out.hasCustom = !!ic;
  if (ic) {
    const shape = ic.querySelector('path,circle,line,rect,polyline');
    const html = document.documentElement;
    const m = (label) => { const cs = getComputedStyle(shape); const r = ic.getBoundingClientRect(); const vb = ic.viewBox.baseVal.width || 24; return { label, attr: ic.getAttribute('stroke-width'), sw: cs.strokeWidth, w: r.width, screen: +(parseFloat(cs.strokeWidth) * r.width / vb).toFixed(3), color: getComputedStyle(ic).color, stroke: cs.stroke }; };
    const rows = [];
    const set = (k, v) => html.style.setProperty(k, v);
    rows.push(m('預設'));
    set('--customize-size', '48'); rows.push(m('size 48'));
    html.classList.add('non-scaling-stroke'); rows.push(m('size 48 + non-scaling'));
    set('--customize-size', '16'); rows.push(m('size 16 + non-scaling'));
    html.classList.remove('non-scaling-stroke'); rows.push(m('size 16'));
    set('--customize-strokeWidth', '1'); set('--customize-size', '24'); rows.push(m('sw 1'));
    set('--customize-color', '#00ff00'); rows.push(m('color #0f0'));
    set('--customize-size', '24'); set('--customize-strokeWidth', '2'); set('--customize-color', 'currentColor');
    out.custom = rows;
    out.customCount = document.querySelectorAll('.lucide-icon.customizable').length;
  }
  let follow = 0, total = 0;
  for (const s of document.querySelectorAll('body svg.lucide')) { const sh = s.querySelector('path,circle,line,rect,polyline'); if (!sh) continue; total++; if (getComputedStyle(sh).stroke === getComputedStyle(s).color) follow++; }
  out.follow = follow + '/' + total;
  out.htmlClass = document.documentElement.className;
  out.bg = getComputedStyle(document.body).backgroundColor;
  return JSON.stringify(out);
})()`;

const sock = await new Promise(async (res, rej) => { const s = new WebSocket(await ws()); s.onopen = () => res(s); s.onerror = () => rej(new Error('ws fail')); });
let id = 0; const pending = new Map();
sock.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise((res) => { const myId = ++id; pending.set(myId, res); sock.send(JSON.stringify({ id: myId, method, params, ...(sessionId ? { sessionId } : {}) })); });

for (const scheme of ['dark', 'light']) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId); await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] }, sessionId);
  await send('Page.navigate', { url: URL }, sessionId);
  await new Promise(r => setTimeout(r, 7000));
  const r = await send('Runtime.evaluate', { expression: EVAL, returnByValue: true, awaitPromise: true }, sessionId);
  const v = r.result?.result?.value;
  console.log(`### ${URL} prefers=${scheme}`);
  console.log(v ? JSON.stringify(JSON.parse(v), null, 1) : JSON.stringify(r).slice(0, 300));
  await send('Target.closeTarget', { targetId });
}
sock.close(); kill();
