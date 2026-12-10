#!/usr/bin/env node
/**
 * _ts-sizelink2-2026-10-01.mjs — v1 量到 0/5 連動。先看到現象再下結論。
 * 假設可能錯在：我挑到的 --my-anchor 元素不是規則真正解析到的那一個
 * （anchor-name 可重複，且 anchor-scope 會限制可及範圍）。
 * 所以這支改成：列出所有 anchor-name: --my-anchor 的元素 + #my-target-size 的
 * 完整 computed，並逐一改每個候選的寬度看誰能驅動它。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = 'https://api.example.com/';
const PORT = 9601 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-sl2-'));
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
  const ts = getComputedStyle(t);
  const info = {
    targetComputed: { width: ts.width, position: ts.position,
      positionAnchor: ts.getPropertyValue('position-anchor'),
      top: ts.top, left: ts.left, right: ts.right, bottom: ts.bottom },
    /* 它的 inline/規則來源 */
    matched: [],
    candidates: [],
  };
  /* 列出所有 anchor-name: --my-anchor 的元素 */
  for (const el of document.querySelectorAll('*')) {
    const an = getComputedStyle(el).getPropertyValue('anchor-name');
    if (an && an.split(',').map(s => s.trim()).includes('--my-anchor')) {
      const r = el.getBoundingClientRect();
      info.candidates.push({ tag: el.tagName.toLowerCase(), id: el.id || null,
        cls: (typeof el.className === 'string' ? el.className : '').slice(0, 40),
        w: +r.width.toFixed(1), h: +r.height.toFixed(1), y: Math.round(r.y),
        anchorScope: getComputedStyle(el.parentElement || document.body).getPropertyValue('anchor-scope') || 'none' });
    }
  }
  /* 逐一改每個候選的寬度，看誰能驅動 target */
  const drives = [];
  const all = [...document.querySelectorAll('*')].filter(el => {
    const an = getComputedStyle(el).getPropertyValue('anchor-name');
    return an && an.split(',').map(s => s.trim()).includes('--my-anchor');
  });
  for (const el of all) {
    const saved = el.getAttribute('style') || '';
    const before = +t.getBoundingClientRect().width.toFixed(1);
    el.setAttribute('style', saved + ';width:333px;');
    await wait(450);
    const after = +t.getBoundingClientRect().width.toFixed(1);
    el.setAttribute('style', saved); await wait(200);
    drives.push({ id: el.id || el.tagName.toLowerCase(), targetBefore: before, targetAfter: after,
                  drove: Math.abs(after - before) > 1 });
  }
  info.drives = drives;
  /* 同時測「規則裡沒有具名」的那兩個：#my-target-fallback 用 anchor-size(width) 隱式 */
  const fb = document.getElementById('my-target-fallback');
  if (fb) {
    const fbCs = getComputedStyle(fb);
    let fbAnchor = null;
    const name = fbCs.getPropertyValue('position-anchor');
    for (const el of document.querySelectorAll('*')) {
      if (getComputedStyle(el).getPropertyValue('anchor-name') === name) { fbAnchor = el; break; }
    }
    if (fbAnchor) {
      const saved = fbAnchor.getAttribute('style') || '';
      const b = { anchor: +fbAnchor.getBoundingClientRect().width.toFixed(1), target: +fb.getBoundingClientRect().width.toFixed(1) };
      fbAnchor.setAttribute('style', saved + ';width:333px;'); await wait(500);
      const a = { anchor: +fbAnchor.getBoundingClientRect().width.toFixed(1), target: +fb.getBoundingClientRect().width.toFixed(1) };
      fbAnchor.setAttribute('style', saved); await wait(250);
      info.implicitTest = { rule: 'width: anchor-size(width)  (隱式，跟著 position-anchor)',
        positionAnchor: name, before: b, after: a, followed: Math.abs(a.target - a.anchor) < 1.5 };
    }
  }
  return info;
})()` }, sessionId);
cleanup();
if (r?.result?.exceptionDetails) { console.log('ERR', r.result.exceptionDetails.exception?.description?.slice(0,500)); process.exit(1); }
const v = r?.result?.result?.value;
console.log('#my-target-size 的 computed:'); console.log('  ', JSON.stringify(v.targetComputed));
console.log(`\nanchor-name: --my-anchor 的元素有 ${v.candidates.length} 個:`);
for (const c of v.candidates) console.log(`   <${c.tag}${c.id ? '#' + c.id : ''} class="${c.cls}"> ${c.w}x${c.h} y=${c.y}`);
console.log('\n逐一改寬度，誰能驅動 #my-target-size:');
for (const d of v.drives) console.log(`   ${String(d.id).padEnd(24)} target ${d.targetBefore} → ${d.targetAfter}  ${d.drove ? '✅ 驅動了' : '—'}`);
console.log('\n隱式 anchor-size(width) 測試（#my-target-fallback）:');
console.log('  ', JSON.stringify(v.implicitTest, null, 2));
