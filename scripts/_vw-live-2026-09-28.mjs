#!/usr/bin/env node
/* _vw-live-2026-09-28.mjs — G-27：選站前必須驗「線上真的渲染」而不只是「CSS 裡有」
 * 開真瀏覽器，量 computed writing-mode / text-orientation / ruby，
 * 並量元素的 box 方向（直排元素應該是「窄而高」）。
 * 用法：node scripts/_vw-live-2026-09-28.mjs <url> [...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'vwlive-'));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--window-size=1280,900', '--hide-scrollbars',
], { stdio: 'ignore' });

/* 🔴 55 支 .mjs 都漏了這個：node 被殺時 finally 不跑 → 永生瀏覽器 */
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function ws() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return (await r.json()).webSocketDebuggerUrl;
    } catch { await new Promise(r => setTimeout(r, 250)); }
  }
  throw new Error('Chrome 沒起來');
}

const EVAL = `(() => {
  const out = { vertical: [], ruby: [], emphasis: [], counts: {} };
  const els = [...document.querySelectorAll('*')];
  let v = 0, up = 0, tcu = 0;
  for (const el of els) {
    const cs = getComputedStyle(el);
    const wm = cs.writingMode;
    if (wm && wm !== 'horizontal-tb') {
      v++;
      const r = el.getBoundingClientRect();
      if (out.vertical.length < 12) out.vertical.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().slice(0, 48),
        wm, to: cs.textOrientation, tcu: cs.textCombineUpright,
        w: Math.round(r.width), h: Math.round(r.height),
        tall: r.height > r.width,
        text: (el.textContent || '').trim().slice(0, 18),
      });
    }
    if (cs.textOrientation && cs.textOrientation !== 'mixed') up++;
    if (cs.textCombineUpright && cs.textCombineUpright !== 'none') tcu++;
    if (cs.textEmphasisStyle && cs.textEmphasisStyle !== 'none' && out.emphasis.length < 6)
      out.emphasis.push({ tag: el.tagName.toLowerCase(), style: cs.textEmphasisStyle, color: cs.textEmphasisColor });
  }
  for (const el of document.querySelectorAll('ruby')) {
    const cs = getComputedStyle(el);
    if (out.ruby.length < 6) out.ruby.push({ pos: cs.rubyPosition, align: cs.rubyAlign, text: (el.textContent||'').trim().slice(0,14) });
  }
  out.counts = {
    verticalEls: v, textOrientationNonMixed: up, textCombineUprightNonNone: tcu,
    rubyEls: document.querySelectorAll('ruby').length,
    rtEls: document.querySelectorAll('rt').length,
    total: els.length,
  };
  return JSON.stringify(out);
})()`;

const url0 = await ws();
const { default: WS } = await import('ws').catch(() => ({ default: null }));

/* 不依賴 ws 套件：用 CDP HTTP + WebSocket（node 22 內建 WebSocket） */
function connect(u) {
  return new Promise((res, rej) => {
    const s = new (globalThis.WebSocket || WS)(u);
    s.onopen = () => res(s); s.onerror = e => rej(new Error('ws fail'));
  });
}
const sock = await connect(url0);
let id = 0;
const pending = new Map();
sock.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}, sessionId) => new Promise((res) => {
  const myId = ++id;
  pending.set(myId, res);
  sock.send(JSON.stringify({ id: myId, method, params, ...(sessionId ? { sessionId } : {}) }));
});

for (const url of process.argv.slice(2)) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Page.navigate', { url }, sessionId);
  await new Promise(r => setTimeout(r, 6000));
  const r = await send('Runtime.evaluate', { expression: EVAL, returnByValue: true }, sessionId);
  console.log(`\n### ${url}`);
  if (r.result?.result?.value) {
    const d = JSON.parse(r.result.result.value);
    console.log('  counts:', JSON.stringify(d.counts));
    for (const v of d.vertical) console.log(`  直排 <${v.tag}.${v.cls}> wm=${v.wm} to=${v.to} tcu=${v.tcu} box=${v.w}x${v.h} 高>寬=${v.tall} 「${v.text}」`);
    for (const x of d.ruby) console.log(`  ruby pos=${x.pos} align=${x.align} 「${x.text}」`);
    for (const x of d.emphasis) console.log(`  emphasis <${x.tag}> ${x.style} ${x.color}`);
    if (!d.vertical.length) console.log('  ⚠ computed 上沒有任何直排元素 —— CSS 有但沒渲染（G-27 排除）');
  } else {
    console.log('  ✗ evaluate 失敗', JSON.stringify(r).slice(0, 200));
  }
  await send('Target.closeTarget', { targetId });
}
sock.close();
kill();
