#!/usr/bin/env node
/* _cd-chevron-2026-11-24.mjs — 原站 /rides/ 箭頭面板：clip-path 寫兩遍（sm: 與 sm:rtl:）但內距是物理 pr-[88px] pl-11
 * 量 ar／en 兩頁 1280 寬：面板 rect、computed clip-path／padding、面板內每一行文字（Range rects）
 *   對每一行：上下緣處 clip 多邊形在「尖端那一側」的邊界 x，與文字的那一側 x 比 ⇒ 被切掉的 px（>0 ＝字被吃）
 *   另算兩個 polygon 是否互為鏡像（x → 100% − x）
 * 截圖存 $TMPDIR/cd-chevron-{ar,en}.png
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-cdc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };
const SCAN = String.raw`(async () => {
  const el = [...document.querySelectorAll('div')].find(d => /clip-path:polygon/.test(d.className));
  if (!el) return { err: 'no panel' };
  el.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 1200));
  const cs = getComputedStyle(el); const R = el.getBoundingClientRect();
  const pts = [...cs.clipPath.matchAll(/(-?[\d.]+)(px|%)\s+(-?[\d.]+)(px|%)/g)].map(m => [m[2] === '%' ? R.width * m[1] / 100 : +m[1], m[4] === '%' ? R.height * m[3] / 100 : +m[3]]);
  // 多邊形在高度 y 時的左右邊界（掃描線）
  const span = y => { const xs = []; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1)); } xs.sort((a, b) => a - b); return [xs[0], xs[xs.length - 1]]; };
  const lines = []; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n; while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n);
    for (const r of rg.getClientRects()) { if (r.width < 2) continue; const t = r.top - R.top, b = r.bottom - R.top, L = r.left - R.left, Rt = r.right - R.left;
      const [l1, r1] = span(Math.max(0.5, t)), [l2, r2] = span(Math.min(R.height - 0.5, b));
      lines.push({ txt: n.textContent.trim().slice(0, 24), L: Math.round(L), R: Math.round(Rt), cutL: Math.round(Math.max(l1, l2) - L), cutR: Math.round(Rt - Math.min(r1, r2)) }); } }
  return { dir: document.documentElement.dir, w: Math.round(R.width), h: Math.round(R.height), clip: cs.clipPath, pl: cs.paddingLeft, pr: cs.paddingRight, pts: pts.map(p => p.map(Math.round)), lines, y: Math.round(R.top + scrollY) };
})()`;
const out = {};
for (const [k, u] of [['ar', 'https://api.example.com/ar-ae/rides/'], ['en', 'https://api.example.com/en-ae/rides/']]) {
  await send('Page.enable'); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.navigate', { url: u }); await sleep(9000);
  const r = await ev(SCAN); out[k] = r;
  console.log(`\n== ${k} dir=${r.dir} panel ${r.w}×${r.h} padding-left=${r.pl} padding-right=${r.pr}`);
  console.log('   clip', r.clip); console.log('   pts', JSON.stringify(r.pts));
  for (const l of r.lines) console.log(`   ${String(l.cutL).padStart(4)} ${String(l.cutR).padStart(4)}  [${l.L}–${l.R}] ${l.txt}`);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(path.join(process.env.TMPDIR || '/tmp', `cd-chevron-${k}.png`), Buffer.from(shot.result.data, 'base64'));
}
const a = out.ar.pts, e = out.en.pts, w = out.ar.w;
const mirrored = a.length === e.length && e.every(([x, y]) => a.some(([ax, ay]) => Math.abs(ax - (w - x)) <= 2 && Math.abs(ay - y) <= 2));
console.log(`\n兩個 polygon 互為鏡像？ ${mirrored}`);
console.log('（cutL/cutR > 0 ＝ 該行文字有 N px 在多邊形外，被切掉）');
kill(); process.exit(0);
