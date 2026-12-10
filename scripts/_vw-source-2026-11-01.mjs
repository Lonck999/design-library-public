#!/usr/bin/env node
/* 2026-11-01 vertical-writing 第 2 份 —— 直排規則「從哪來」（CDP 版）
 *
 * 09-28 的 _cand-vertical 是 fetch 版：bunshun 量到 writing-mode 0，
 * 但 _vw-live 開真瀏覽器量到 21 個直排元素（含本文段落）。
 * ⇒ 這支用 CSS.styleSheetAdded + getStyleSheetText 拿**所有**樣式表
 *   （含 JS 注入、跨網域），列出每條含直排相關屬性的規則與來源 host；
 *   另掃 style="" 行內宣告。G-7：第一方／外站分開。
 * 🔴 exit handler 必備（scripts/LESSONS.md §十三）。
 * 用法：node scripts/_vw-source-2026-11-01.mjs <url> [...]
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'vwsrc-'));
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
let id = 0; const pending = new Map(); const listeners = [];
sock.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method) for (const f of listeners) f(m);
};
const send = (method, params = {}, sessionId) => new Promise((res) => {
  const i = ++id; pending.set(i, res);
  sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
});

const PROPS = /(writing-mode|text-orientation|text-combine-upright|text-emphasis[a-z-]*|ruby-[a-z]+|line-break|font-feature-settings|text-spacing-trim|text-autospace|(?:margin|padding|border|inset)-(?:inline|block)(?:-(?:start|end))?|inline-size|block-size)\s*:\s*([^;}]+)/gi;

for (const url of process.argv.slice(2)) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const sheets = new Map();
  listeners.push((m) => { if (m.sessionId === sessionId && m.method === 'CSS.styleSheetAdded') sheets.set(m.params.header.styleSheetId, m.params.header); });
  await send('Page.enable', {}, sessionId);
  await send('DOM.enable', {}, sessionId);
  await send('CSS.enable', {}, sessionId);
  await send('Page.navigate', { url }, sessionId);
  await new Promise(r => setTimeout(r, 8000));
  const host = new URL(url).hostname.replace(/^www\./, '');
  console.log(`\n### ${url}  （樣式表 ${sheets.size} 張）`);
  for (const [sid, h] of sheets) {
    const r = await send('CSS.getStyleSheetText', { styleSheetId: sid }, sessionId);
    const text = (r.result?.text || '').replace(/\/\*[\s\S]*?\*\//g, '');
    const src = h.sourceURL || (h.isInline ? '(inline <style>)' : '(constructed/注入)');
    let srcHost = '';
    try { srcHost = new URL(h.sourceURL).hostname; } catch {}
    const first = !srcHost || srcHost.endsWith(host);
    const hits = [];
    for (const m of text.matchAll(PROPS)) {
      const v = m[2].trim().toLowerCase();
      if (['unset', 'initial', 'revert', 'inherit'].includes(v)) continue;
      const before = text.slice(0, m.index);
      const sel = before.slice(before.lastIndexOf('}') + 1, before.lastIndexOf('{')).trim().replace(/\s+/g, ' ').slice(-70);
      hits.push(`${sel} { ${m[1]}: ${v} }`);
    }
    if (hits.length) {
      console.log(`  ${first ? '第一方' : '外站  '} ${src.slice(0, 90)}  origin=${h.origin} 命中 ${hits.length}`);
      for (const x of hits.slice(0, 25)) console.log('     ' + x);
    }
  }
  const inl = await send('Runtime.evaluate', { expression: `[...document.querySelectorAll('[style*="writing-mode"],[style*="vertical"]')].map(e=>e.tagName+'.'+e.className+' '+e.getAttribute('style')).slice(0,10)`, returnByValue: true }, sessionId);
  console.log('  行內 style 直排：', JSON.stringify(inl.result?.result?.value));
  await send('Target.closeTarget', { targetId });
}
sock.close();
cleanup();
