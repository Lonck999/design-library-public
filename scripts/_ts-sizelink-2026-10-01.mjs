#!/usr/bin/env node
/**
 * _ts-sizelink-2026-10-01.mjs — anchor-size() 的「尺寸連動」要有直接證據。
 * 不靠站上的 toggle（它改的是 --anchor-width 影響 #my-anchor-update），
 * 改成自己改 anchor 的寬度，量 #my-target-size 的寬度跟不跟。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = 'https://api.example.com/';
const PORT = 9501 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-sl-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT','SIGTERM','SIGHUP','uncaughtException']) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {}
    await new Promise(r => setTimeout(r, 300));
  } throw new Error('Chrome 沒起來');
}
const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sid) => new Promise(res => { const mid = ++id; waiting.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, sessionId: sid })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
await S('Page.navigate', { url: URL_ });
await new Promise(r => setTimeout(r, 7000));

const r = await S('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const t = document.getElementById('my-target-size');
  if (!t) return { error: '#my-target-size 不存在' };
  /* 找出它的 anchor：規則寫的是 anchor-size(--my-anchor width) */
  let a = null;
  for (const el of document.querySelectorAll('.anchor')) {
    if (getComputedStyle(el).getPropertyValue('anchor-name') === '--my-anchor') { a = el; break; }
  }
  if (!a) return { error: 'anchor-name: --my-anchor 的元素找不到' };
  const read = () => ({ anchorW: +a.getBoundingClientRect().width.toFixed(1),
                        targetW: +t.getBoundingClientRect().width.toFixed(1),
                        targetCsW: getComputedStyle(t).width });
  const saved = a.getAttribute('style') || '';
  const series = [];
  series.push({ set: '（原始）', ...read() });
  for (const w of ['300px', '160px', '80px']) {
    a.setAttribute('style', saved + ';width:' + w + ';');
    await wait(500);
    series.push({ set: w, ...read() });
  }
  a.setAttribute('style', saved); await wait(300);
  series.push({ set: '（還原）', ...read() });
  return { series, rule: 'width: anchor-size(--my-anchor width)' };
})()` }, sessionId);
cleanup();
const v = r?.result?.result?.value;
if (r?.result?.exceptionDetails) { console.log('ERR', r.result.exceptionDetails.exception?.description?.slice(0,400)); process.exit(1); }
if (v?.error) { console.log('❌', v.error); process.exit(1); }
console.log('規則：', v.rule);
console.log('anchor 寬度 → target 寬度');
for (const s of v.series) console.log(`   設 ${String(s.set).padEnd(10)} anchor=${String(s.anchorW).padEnd(7)} target=${String(s.targetW).padEnd(7)} (computed ${s.targetCsW})`);
const follows = v.series.filter(s => Math.abs(s.anchorW - s.targetW) < 1.5).length;
console.log(`\n${follows === v.series.length ? '✅ 每一次 target 寬度都等於 anchor 寬度 —— 尺寸真的是連動的' : `⚠ ${follows}/${v.series.length} 次相等`}`);
