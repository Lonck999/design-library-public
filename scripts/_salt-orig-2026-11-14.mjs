#!/usr/bin/env node
/* _salt-orig-2026-11-14.mjs — Salt 原站實測（強制淺色＋data-mode=dark 兩輪），寫 captures/salt-zindex/_salt-orig.json
 *   A  --salt-zIndex-* 宣告在哪個元素（class 掛在誰身上）
 *   B  別名反事實：.saltOverlayPanel 平時 z；在它身上設 --saltOverlay-zIndex: 42 → z 必須變 42；移除 → 回 1500
 *   C  Dialog 頁：打開 dialog 後 .saltDialog z、scrim z；dialog 是不是 top layer（:modal）
 *   D  兩主題的關鍵 --salt-* 色值（provider 元素 computed）
 *   E  按鈕（.saltButton 三種 appearance）computed 外形
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 90);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-so-'));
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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { err: r.result.exceptionDetails.exception?.description?.slice(0, 200) }; return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
const go = async u => { await send('Page.navigate', { url: u }); await sleep(7000); };
const out = {};

await go('https://api.example.com/salt/components/menu/examples');
out.A = await ev(`(() => { const r = [];
  for (const el of [document.documentElement, document.body, ...document.querySelectorAll('[class*="salt-theme"],[class*="salt-density"]')].slice(0, 8)) {
    r.push({ tag: el.tagName, cls: String(el.className).slice(0, 120), mode: el.getAttribute('data-mode'), flyover: getComputedStyle(el).getPropertyValue('--salt-zIndex-flyover').trim() }); }
  return r; })()`);
await ev(`(() => { const b = document.querySelector('main button[aria-haspopup]'); b.scrollIntoView({block:'center'}); b.click(); })()`);
await sleep(1500);
out.B = await ev(`(() => { const p = document.querySelector('.saltOverlayPanel, .saltMenuPanel'); if (!p) return { err: 'no panel' };
  const cls = String(p.className).slice(0, 80); const z0 = getComputedStyle(p).zIndex; const alias0 = getComputedStyle(p).getPropertyValue('--saltOverlay-zIndex').trim() || '(unset)';
  p.style.setProperty('--saltOverlay-zIndex', '42'); const z1 = getComputedStyle(p).zIndex;
  p.style.removeProperty('--saltOverlay-zIndex'); const z2 = getComputedStyle(p).zIndex;
  document.documentElement.style.setProperty('--salt-zIndex-flyover', '7'); const zGlobalOnRoot = getComputedStyle(p).zIndex; document.documentElement.style.removeProperty('--salt-zIndex-flyover');
  const prov = p.closest('[class*="salt-density"]'); let zGlobalOnProvider = null;
  if (prov) { prov.style.setProperty('--salt-zIndex-flyover', '7'); zGlobalOnProvider = getComputedStyle(p).zIndex; prov.style.removeProperty('--salt-zIndex-flyover'); }
  return { cls, z0, alias0, zAlias42: z1, zRemoved: z2, zGlobalOnRoot, providerCls: prov ? String(prov.className).slice(0,100) : null, zGlobalOnProvider, inBody: p.parentElement === document.body, parent: String(p.parentElement.className).slice(0,80) }; })()`);

await go('https://api.example.com/salt/components/dialog/examples');
const opened = await ev(`(() => { const b = [...document.querySelectorAll('main button')].find(x => /open/i.test(x.textContent)); if (!b) return 'no button'; b.scrollIntoView({block:'center'}); b.click(); return b.textContent.trim(); })()`);
await sleep(1800);
out.C = await ev(`(() => { const d = document.querySelector('.saltDialog'); if (!d) return { err: 'no dialog', opened: ${JSON.stringify(opened)} };
  const cs = getComputedStyle(d); let modal = null; try { modal = d.matches(':modal'); } catch {}
  const scrims = [...document.querySelectorAll('[class*="Scrim"],[class*="scrim"],[class*="Overlay-root"]')].map(s => String(s.className).slice(0,60) + ' z=' + getComputedStyle(s).zIndex + ' pos=' + getComputedStyle(s).position);
  return { opened: ${JSON.stringify(opened)}, tag: d.tagName, z: cs.zIndex, pos: cs.position, modal, scrims, parentChain: (() => { const a = []; let e = d.parentElement; while (e && a.length < 4) { a.push(e.tagName + '.' + String(e.className).slice(0, 40) + ' z=' + getComputedStyle(e).zIndex); e = e.parentElement; } return a; })() }; })()`);

const COLORS = ['--salt-container-primary-background', '--salt-container-secondary-background', '--salt-container-primary-borderColor', '--salt-content-primary-foreground', '--salt-content-secondary-foreground',
  '--salt-actionable-accented-background', '--salt-actionable-accented-background-hover', '--salt-actionable-accented-foreground', '--salt-actionable-bordered-borderColor', '--salt-actionable-bordered-foreground',
  '--salt-selectable-background-selected', '--salt-selectable-borderColor-selected', '--salt-focused-outlineColor', '--salt-overlayable-background', '--salt-overlayable-shadow-popout', '--salt-overlayable-shadow-modal',
  '--salt-overlayable-shadow-drag', '--salt-overlayable-shadow-scroll', '--salt-overlayable-shadow', '--salt-overlayable-scrim', '--salt-status-info-foreground-decorative', '--salt-status-error-borderColor', '--salt-status-success-foreground-decorative',
  '--salt-palette-corner', '--salt-curve-100', '--salt-size-border', '--salt-size-base', '--salt-spacing-100', '--salt-text-fontFamily', '--salt-text-fontSize', '--salt-separable-primary-borderColor'];
const readColors = `(() => { const el = document.querySelector('[class*="salt-density"]') || document.documentElement; const cs = getComputedStyle(el); const o = {}; for (const k of ${JSON.stringify(COLORS)}) o[k] = cs.getPropertyValue(k).trim(); o._mode = el.getAttribute('data-mode'); return o; })()`;
await go('https://api.example.com/salt/components/button/examples');
out.D = { light: await ev(readColors) };
out.E = await ev(`(() => [...document.querySelectorAll('main .saltButton')].slice(0, 40).map(b => { const c = getComputedStyle(b); return String(b.className).replace(/\\s+/g,'.').slice(0, 70) + ' | bg ' + c.backgroundColor + ' | fg ' + c.color + ' | bd ' + c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor + ' | r ' + c.borderTopLeftRadius + ' | h ' + Math.round(b.getBoundingClientRect().height) + ' | pad ' + c.paddingLeft + ' | fs ' + c.fontSize + '/' + c.fontWeight + ' ' + c.fontFamily.slice(0, 30); }).filter((x, i, a) => a.indexOf(x) === i).slice(0, 12))()`);
await ev(`(() => { for (const el of document.querySelectorAll('[data-mode]')) el.setAttribute('data-mode', 'dark'); document.documentElement.setAttribute('data-mode','dark'); })()`);
await sleep(800);
out.D.dark = await ev(readColors);
writeFileSync(new URL('../captures/salt-zindex/_salt-orig.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
sock.close(); kill(); process.exit(0);
