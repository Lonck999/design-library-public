#!/usr/bin/env node
/* 2026-10-31 本機字型探測（標點配對版）：text-spacing-trim 在「系統字」上有沒有作用（bundle 是 .no-webfonts）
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
  const rows=[];
  const CASES=[['ja','"Hiragino Sans"'],['zh-Hant','"PingFang TC"'],['zh-Hant','"Hiragino Sans"']];
  const STR=['，「','。」','、「','」，','（「','A，B'];
  for (const [lang,ff] of CASES) for (const s of STR) {
    const r={lang,ff,s};
    for (const tst of ['space-all','normal','trim-start']) {
      const p=document.createElement('span'); p.lang=lang;
      p.style.cssText='font-size:20px;font-family:'+ff+';text-spacing-trim:'+tst+';white-space:nowrap;display:inline-block';
      p.textContent='あ'+s+'あ';
      const d=document.createElement('div'); d.lang=lang; d.appendChild(p); document.body.appendChild(d); await document.fonts.ready;
      r[tst]=+(p.getBoundingClientRect().width/20-2).toFixed(3); d.remove();
    }
    rows.push(r);
  }
  return rows;
})()`);
console.table(out);
cleanup(); process.exit(0);
