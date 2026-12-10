#!/usr/bin/env node
/* _gs-orig-2026-11-15.mjs — glyph-stroked 第 1 份：量原站 charm.land 的膨膨字（給 bundle 對照用）。
 * 量三個寬度（390／768／1280）下：h3.puffy span 與 h3[data-puff] 的 font-size、stroke-width、比值、
 * ::before 的 fill／stroke、::after 補丁尺寸；並截每個標題的 clip 圖到 captures/charm-puffy/_gs-orig-*.png。
 * 輸出 captures/charm-puffy/_gs-orig.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-gso-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {}
    await sleep(300);
  }
  throw new Error('no chrome');
}
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../captures/charm-puffy');
const M = `(() => {
  const pick = (el, pseudo) => { const cs = getComputedStyle(el, pseudo); return { fs: parseFloat(cs.fontSize), sw: parseFloat(cs.webkitTextStrokeWidth), sc: cs.webkitTextStrokeColor, fill: cs.webkitTextFillColor, po: cs.paintOrder, z: cs.zIndex, pos: cs.position, content: pseudo ? cs.content : undefined, w: cs.width, h: cs.height, top: cs.top, left: cs.left, ff: cs.fontFamily.split(',')[0], fw: cs.fontWeight }; };
  const out = [];
  for (const el of document.querySelectorAll('h3.puffy > span, h3.puffy > a, h3[data-puff]')) {
    const r = el.getBoundingClientRect();
    out.push({ kind: el.matches('h3') ? 'data-puff' : 'puffy', text: el.textContent.trim().slice(0, 20), rect: [r.x, r.y + scrollY, r.width, r.height].map(Math.round),
      base: pick(el), before: pick(el, '::before'), after: el.matches('h3') ? pick(el, '::after') : null });
  }
  return { rem: parseFloat(getComputedStyle(document.documentElement).fontSize), bg: getComputedStyle(document.body).backgroundColor, out };
})()`;
await send('Page.enable'); await send('Runtime.enable');
const res = {};
for (const w of [390, 768, 1280]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Page.navigate', { url: 'https://api.example.com/' });
  await sleep(6000);
  res[w] = await ev(M);
  if (w === 1280) {
    for (const [i, h] of res[w].out.entries()) {
      if (i > 2 && h.kind === 'puffy') continue;
      const [x, y, ww, hh] = h.rect;
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: Math.max(0, x - 20), y: Math.max(0, y - 20), width: ww + 40, height: hh + 40, scale: 2 } });
      writeFileSync(path.join(OUT, `_gs-orig-${i}.png`), Buffer.from(r.result.data, 'base64'));
    }
  }
}
writeFileSync(path.join(OUT, '_gs-orig.json'), JSON.stringify(res, null, 1));
for (const [w, r] of Object.entries(res)) { console.log(`@${w} rem=${r.rem} bg=${r.bg} n=${r.out.length}`);
  for (const h of r.out.slice(0, 20)) console.log(`  ${h.kind} "${h.text}" fs=${h.base.fs} sw=${h.base.sw} rel=${(h.base.sw/h.base.fs).toFixed(3)} fill=${h.base.fill} sc=${h.base.sc} | before fill=${h.before.fill} sw=${h.before.sw} z=${h.before.z} | after ${h.after ? h.after.w + 'x' + h.after.h + ' ' + h.after.top + '/' + h.after.left : '-'}`); }
process.exit(0);
