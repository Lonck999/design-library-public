#!/usr/bin/env node
/* 2026-10-31 本機字型探測：text-spacing-trim 在「系統字」上有沒有作用（bundle 是 .no-webfonts）
 * 問題：原站用 Noto Sans JP（web font，有 halt/chws）；bundle 改系統字 Hiragino Sans／PingFang TC，
 *       trim 會不會失效？繁中的標點位置跟日文不同（clreq：句讀置中），trim 會不會切壞字？
 * 🔴 不猜：每種字型 × 三種設定量「行首「」、「行中」「 相鄰」、「第二行行首「」的寬度
 * 用法：node scripts/_ym-fontprobe-2026-10-31.mjs
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const PORT = 9333 + Math.floor(Math.random() * 300);
const profile = await mkdtemp(path.join(tmpdir(), 'ymfp-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--window-size=1200,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'uncaughtException']) process.on(s, e => { if (e?.stack) console.error(e.stack); cleanup(); process.exit(1); });
let ws;
for (let i = 0; i < 60 && !ws; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); ws = new WebSocket(j.webSocketDebuggerUrl); } catch { await new Promise(r => setTimeout(r, 300)); } }
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(res => { const mid = ++id; waiting.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
const ev = async x => { const r = await S('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
const out = await ev(`(async () => {
  const FONTS = [['ja','"Hiragino Sans"'],['ja','"Hiragino Kaku Gothic ProN"'],['zh-Hant','"PingFang TC"'],['zh-Hant','"Heiti TC"'],['ja','sans-serif'],['zh-Hant','sans-serif']];
  const SET = ['space-all','normal','trim-start'];
  const rows = [];
  const w = (p, i) => { const r = document.createRange(); r.setStart(p.firstChild, i); r.setEnd(p.firstChild, i + 1); return r.getBoundingClientRect(); };
  for (const [lang, ff] of FONTS) for (const tst of SET) {
    const p = document.createElement('p'); p.lang = lang;
    p.style.cssText = 'font-size:20px;margin:0;font-family:' + ff + ';text-spacing-trim:' + tst + ';inline-size:10em;line-break:strict';
    // 第一行行首「、行中 」「 相鄰、第二行行首「（第 10 字斷行後）
    p.textContent = '「あいう」「えおかき「くけこさしすせそ';
    document.body.appendChild(p); await document.fonts.ready;
    const fs = 20;
    const first = w(p, 0).width / fs;
    const adjClose = w(p, 4).width / fs, adjOpen = w(p, 5).width / fs;
    // 找第二行第一個字
    const tops = [...p.firstChild.textContent].map((_, i) => Math.round(w(p, i).top));
    const j = tops.findIndex(t => t !== tops[0]);
    const second = j > 0 ? { ch: p.firstChild.textContent[j], em: w(p, j).width / fs } : null;
    const used = getComputedStyle(p).fontFamily;
    p.remove();
    rows.push({ lang, ff, tst, first: +first.toFixed(3), adj: +(adjClose + adjOpen).toFixed(3), second: second && { ch: second.ch, em: +second.em.toFixed(3) } });
  }
  return rows;
})()`);
console.table(out.map(r => ({ lang: r.lang, font: r.ff, set: r.tst, '行首「': r.first, '」「相鄰合計': r.adj, '第二行首': r.second ? r.second.ch + ' ' + r.second.em : '-' })));
cleanup(); process.exit(0);
