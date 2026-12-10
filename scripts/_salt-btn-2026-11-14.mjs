#!/usr/bin/env node
/* _salt-btn-2026-11-14.mjs — Salt 按鈕／選項在 light 與 data-mode=dark 兩輪的 computed（補 _salt-orig 的 E：只量了淺色）
 * 量：solid-accented／bordered-neutral／transparent-neutral 的 bg／fg／border；--salt-selectable-background(-hover)；
 *     --salt-container-bold-borderColor；--salt-focused-outline；--salt-text-lineHeight
 * 寫 captures/salt-zindex/_salt-btn.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9200 + Math.floor(Math.random() * 90);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sb-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--force-prefers-color-scheme=light'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: 'https://api.example.com/salt/components/button/examples' });
await sleep(7000);
const READ = `(() => { const q = s => document.querySelector('main ' + s); const o = {};
  for (const [k, s] of [['solidAccented', '.saltButton-solid.saltButton-accented'], ['borderedNeutral', '.saltButton-bordered.saltButton-neutral'], ['transparentNeutral', '.saltButton-transparent.saltButton-neutral'], ['borderedAccented', '.saltButton-bordered.saltButton-accented']]) {
    const b = q(s); if (!b) { o[k] = null; continue; } const c = getComputedStyle(b); o[k] = { bg: c.backgroundColor, fg: c.color, bd: c.borderTopColor, r: c.borderTopLeftRadius, h: Math.round(b.getBoundingClientRect().height) }; }
  const p = document.querySelector('[class*="salt-density-medium"]') || document.documentElement; const cs = getComputedStyle(p);
  for (const v of ['--salt-selectable-background', '--salt-selectable-background-hover', '--salt-selectable-background-selected', '--salt-selectable-borderColor-selected', '--salt-container-bold-borderColor', '--salt-focused-outline', '--salt-text-lineHeight', '--salt-size-fixed-100', '--salt-actionable-solid-background', '--salt-actionable-accented-bold-background', '--salt-actionable-accented-bold-foreground', '--salt-actionable-accented-bold-background-hover', '--salt-content-bold-foreground'])
    o[v] = cs.getPropertyValue(v).trim();
  o._mode = p.getAttribute('data-mode'); return o; })()`;
const out = { light: await ev(READ) };
await ev(`(() => { for (const el of document.querySelectorAll('[data-mode]')) el.setAttribute('data-mode', 'dark'); return 1; })()`);
await sleep(800);
out.dark = await ev(READ);
writeFileSync(new URL('../captures/salt-zindex/_salt-btn.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
sock.close(); kill(); process.exit(0);
