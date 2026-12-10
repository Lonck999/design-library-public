#!/usr/bin/env node
/* 2026-11-01 bunshun（文藝春秋）直排島實測 —— 寫 bundle 前的原站量測
 * 量的是「橫排頁面裡嵌一塊直排」（orthogonal flow）的幾何，不是 CSS 裡有什麼：
 *   ① 直排島的 computed（writing-mode / display / inline-size / block-size）
 *   ② 每一直行（span / p）的 box —— 窄而高才算真的直排
 *   ③ shrink-to-fit：島的寬度 ≈ 內容各行寬度之和（不是父層寬度）
 *   ④ 置中：父層 text-align:center 讓 inline-block 直排島水平置中（左右餘白差）
 *   ⑤ 引文字下げ：h2 span 首行 text-indent 0、續行 1em（直排時是「往下」縮）
 *   ⑥ 字距：本文 p letter-spacing 0.5em、h2 0.2em
 *   ⑦ meta viewport（有沒有手機版）、窄寬時 vw
 * 🔴 exit handler 必備（scripts/LESSONS.md §十三）。
 * 用法：node scripts/_bs-vertical-measure.mjs [url]  （預設 captures/bunshun/page.html 的線上原站）
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL0 = process.argv[2] || 'https://api.example.com/';
const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'bsvm-'));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1440,900', '--lang=ja',
], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('Chrome 沒起來');
}
const sock = new WebSocket(await wsUrl());
await new Promise((res, rej) => { sock.onopen = res; sock.onerror = rej; });
let id = 0; const pending = new Map();
sock.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise((res) => {
  const i = ++id; pending.set(i, res);
  sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
});

const EVAL = `(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height) }; };
  const cs = (el, ...ps) => Object.fromEntries(ps.map(p => [p, getComputedStyle(el)[p]]));
  const out = { viewportMeta: document.querySelector('meta[name=viewport]')?.content || null, vw: innerWidth, islands: [] };
  for (const sel of ['.kvTxt', '.indexIntroductionArea']) {
    const host = document.querySelector(sel);
    if (!host) { out.islands.push({ sel, missing: true }); continue; }
    const isl = sel === '.kvTxt' ? host.querySelector('p') : host.querySelector(':scope > div, div');
    const hb = host.getBoundingClientRect(), ib = isl.getBoundingClientRect();
    const kids = [...isl.querySelectorAll(sel === '.kvTxt' ? 'p' : 'h2 span, p')];
    const lines = (sel === '.kvTxt' ? [isl] : kids).map(k => ({
      tag: k.tagName.toLowerCase(), ...r(k),
      ...cs(k, 'writingMode', 'textIndent', 'letterSpacing', 'lineHeight', 'fontSize', 'fontFamily', 'whiteSpace'),
      text: k.textContent.trim().slice(0, 16),
      rects: k.getClientRects().length,
    }));
    out.islands.push({
      sel,
      host: { ...r(host), ...cs(host, 'textAlign', 'writingMode', 'backgroundImage', 'paddingTop', 'paddingBottom') },
      island: { tag: isl.tagName.toLowerCase(), ...r(isl), ...cs(isl, 'writingMode', 'display', 'textAlign', 'inlineSize', 'blockSize', 'width', 'height') },
      centerGap: { left: Math.round(ib.left - hb.left), right: Math.round(hb.right - ib.right) },
      lines,
      h2: (() => { const h = isl.querySelector('h2'); return h ? { ...r(h), ...cs(h, 'fontSize', 'letterSpacing', 'lineHeight', 'paddingLeft', 'paddingInlineEnd', 'fontFamily') } : null; })(),
    });
  }
  const btn = document.querySelector('.indexIntroductionArea p.linkBtn a');
  if (btn) out.button = { ...r(btn), ...cs(btn, 'backgroundColor', 'color', 'borderRadius', 'paddingTop', 'paddingLeft', 'fontFamily', 'fontSize', 'writingMode') , text: btn.textContent.trim() };
  out.bodyBg = getComputedStyle(document.body).backgroundColor;
  out.footerBg = (() => { const f = document.querySelector('footer, #footer, .footer'); return f ? getComputedStyle(f).backgroundColor : null; })();
  return JSON.stringify(out);
})()`;

for (const w of [1440, 1040, 390]) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 500 }, sessionId);
  await send('Page.enable', {}, sessionId);
  await send('Page.navigate', { url: URL0 }, sessionId);
  await new Promise(r => setTimeout(r, 7000));
  const res = await send('Runtime.evaluate', { expression: EVAL, returnByValue: true }, sessionId);
  console.log(`\n===== 寬 ${w} =====`);
  const v = res.result?.result?.value;
  if (!v) { console.log('evaluate 失敗', JSON.stringify(res).slice(0, 300)); continue; }
  const d = JSON.parse(v);
  console.log(JSON.stringify(d, null, 1));
  await send('Target.closeTarget', { targetId });
}
sock.close();
cleanup();
