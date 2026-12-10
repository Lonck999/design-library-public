#!/usr/bin/env node
/**
 * _ts-theme-why-2026-10-01.mjs — extract 說 dark #0C252C，theme-modes probe 說 #FFFFFF。
 * 兩者不可能同時對。不猜，量三種 prefers-color-scheme 下的 html/body 實際底色。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = 'https://api.example.com/';
const PORT = 9901 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-theme-'));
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

const EXPR = String.raw`(() => {
  const g = el => { const s = getComputedStyle(el);
    return { bg: s.backgroundColor, color: s.color, colorScheme: s.colorScheme }; };
  /* 找出 @media (prefers-color-scheme) 規則有幾條、改了什麼 */
  let pcsRules = [], pcsCount = 0;
  for (const sh of document.styleSheets) {
    let rules; try { rules = sh.cssRules; } catch { continue; }
    for (const r of rules) {
      if (r.media && /prefers-color-scheme/.test(r.conditionText || r.media.mediaText || '')) {
        pcsCount++;
        if (pcsRules.length < 6) pcsRules.push(((r.conditionText || r.media.mediaText) + ' { ' +
          [...r.cssRules].map(x => x.cssText).join(' ').slice(0, 220) + ' }'));
      }
    }
  }
  return {
    matchDark: matchMedia('(prefers-color-scheme: dark)').matches,
    matchLight: matchMedia('(prefers-color-scheme: light)').matches,
    html: g(document.documentElement), body: g(document.body),
    metaColorScheme: document.querySelector('meta[name="color-scheme"]')?.content || null,
    pcsCount, pcsRules,
  };
})()`;

for (const scheme of ['light', 'dark', 'no-preference']) {
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
  await S('Page.navigate', { url: URL_ });
  await new Promise(r => setTimeout(r, 5500));
  const r = await S('Runtime.evaluate', { expression: EXPR, returnByValue: true });
  const v = r?.result?.result?.value;
  console.log(`\n### prefers-color-scheme: ${scheme}`);
  console.log('   matchDark =', v?.matchDark, ' matchLight =', v?.matchLight);
  console.log('   html  ', JSON.stringify(v?.html));
  console.log('   body  ', JSON.stringify(v?.body));
  console.log('   meta[color-scheme] =', v?.metaColorScheme, ' @media(prefers-color-scheme) 規則數 =', v?.pcsCount);
  if (scheme === 'light') for (const s of (v?.pcsRules || [])) console.log('     ', s);
}
cleanup();
