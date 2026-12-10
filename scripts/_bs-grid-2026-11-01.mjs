#!/usr/bin/env node
/* 2026-11-01 bunshun 原稿用紙格 ↔ 字步 實測（原站）
 * 背景 bg_introduction.png 是 33×24 的格（欄寬 33＝線 2＋格 24 等…見 README），
 * 本文 p：font-size 16、letter-spacing 0.5em、line-height 2.07。
 * 量：① 每個字的 Range rect → 同一直行相鄰字的 y 間距（字步）
 *     ② 相鄰直行的 x 間距（行步）
 *     ③ 對格：字的 y 相對於背景原點（center center 鋪法）取 mod 24、x 取 mod 33 —— 是否每個字落在同一個相位
 * 🔴 exit handler 必備。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL0 = process.argv[2] || 'https://api.example.com/';
const SEL = process.argv[3] || '.indexIntroductionArea div p';
const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'bsgrid-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900', '--lang=ja'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
async function wsUrl() { for (let i = 0; i < 60; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {} await new Promise(r => setTimeout(r, 250)); } throw new Error('Chrome 沒起來'); }
const sock = new WebSocket(await wsUrl());
await new Promise((res, rej) => { sock.onopen = res; sock.onerror = rej; });
let id = 0; const pending = new Map();
sock.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise((res) => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

export const GRID_EVAL = (sel, hostSel) => `(() => {
  const host = document.querySelector(${JSON.stringify(hostSel)});
  const hb = host.getBoundingClientRect();
  const cs = getComputedStyle(host);
  const chars = [];
  for (const p of document.querySelectorAll(${JSON.stringify(sel)})) {
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) {
      for (let i = 0; i < n.length; i++) {
        const ch = n.data[i]; if (/\\s/.test(ch)) continue;
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
        const b = r.getBoundingClientRect(); if (!b.width) continue;
        chars.push({ ch, x: b.left - hb.left, y: b.top - hb.top, w: b.width, h: b.height });
      }
    }
  }
  return JSON.stringify({ hostW: hb.width, hostH: hb.height, bgPos: cs.backgroundPosition, bgSize: cs.backgroundSize, bgImg: cs.backgroundImage.slice(0, 120), chars });
})()`;

const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Page.navigate', { url: URL0 }, sessionId);
await new Promise(r => setTimeout(r, 7000));
const res = await send('Runtime.evaluate', { expression: GRID_EVAL(SEL, process.argv[4] || '.indexIntroductionArea'), returnByValue: true }, sessionId);
const d = JSON.parse(res.result.result.value);
console.log(`host ${d.hostW}×${d.hostH}  bg-position ${d.bgPos}  size ${d.bgSize}`);
console.log(`字數 ${d.chars.length}（顯示前 12 筆）`);
for (const c of d.chars.slice(0, 12)) console.log(`  ${c.ch} x=${c.x.toFixed(2)} y=${c.y.toFixed(2)} ${c.w.toFixed(1)}×${c.h.toFixed(1)}`);
if (process.env.HEADS) { const byX = new Map(); for (const c of d.chars) { const k = Math.round(c.x); if (!byX.has(k)) byX.set(k, []); byX.get(k).push(c); }
  for (const [k, a] of [...byX].sort((p, q) => q[0] - p[0])) { a.sort((p, q) => p.y - q.y); console.log(`  行 x=${k} 首字「${a[0].ch}」y=${a[0].y.toFixed(2)}  次字「${a[1]?.ch}」y=${a[1]?.y.toFixed(2)}`); } }
// 字步：同一直行（x 相同）相鄰 y 差
const cols = new Map();
for (const c of d.chars) { const k = Math.round(c.x); if (!cols.has(k)) cols.set(k, []); cols.get(k).push(c); }
const xs = [...cols.keys()].sort((a, b) => b - a);
const steps = [];
for (const k of xs) { const a = cols.get(k).sort((p, q) => p.y - q.y); for (let i = 1; i < a.length; i++) { const s = +(a[i].y - a[i - 1].y).toFixed(2); steps.push(s); if (process.env.SHOWODD && Math.abs(s - steps[0]) > 0.5) console.log(`  字步異常 ${s}px：「${a[i - 1].ch}${a[i].ch}」 x=${k}`); } }
const hist = (arr) => { const m = new Map(); for (const v of arr) m.set(v, (m.get(v) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 6); };
console.log(`直行數 ${xs.length}；字步分佈（y 差）`, JSON.stringify(hist(steps)));
const xsteps = []; for (let i = 1; i < xs.length; i++) xsteps.push(xs[i - 1] - xs[i]);
console.log('行步分佈（x 差）', JSON.stringify(hist(xsteps)));
// 對格：背景 center center 鋪 33×24 → 原點相位 = (hostW/2 - 33/2) mod 33, (hostH/2 - 24/2) mod 24
const TW = 33, TH = 24;
const ox = ((d.hostW / 2 - TW / 2) % TW + TW) % TW, oy = ((d.hostH / 2 - TH / 2) % TH + TH) % TH;
const phx = hist(d.chars.map(c => +(((c.x - ox) % TW + TW) % TW).toFixed(1)));
const phy = hist(d.chars.map(c => +(((c.y - oy) % TH + TH) % TH).toFixed(1)));
console.log(`格原點相位 ox=${ox.toFixed(2)} oy=${oy.toFixed(2)}`);
console.log('字 x 相位（mod 33）', JSON.stringify(phx));
console.log('字 y 相位（mod 24）', JSON.stringify(phy));
sock.close(); cleanup();
