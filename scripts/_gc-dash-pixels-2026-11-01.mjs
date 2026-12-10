#!/usr/bin/env node
/* _gc-dash-pixels-2026-11-01.mjs — 「――」像素層連續性（Range rect 驗不到字形本身的側邊留白）
 * 對 bundle 的 .gc-dash 與原站 bunshun 的 <span style="letter-spacing:normal">――</span>
 * 各截一張 clip 圖，沿 dash 中線逐 px 掃，回報「深色像素的連續段」數與最長斷口。
 * 用法：node scripts/_gc-dash-pixels-2026-11-01.mjs   （需 uv run --with pillow）
 * 🔴 exit handler 必備。 */
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 9333 + Math.floor(Math.random() * 300);
const profile = await mkdtemp(path.join(tmpdir(), 'gcdash-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
let ws; for (let i = 0; i < 60; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; break; } catch { await new Promise(r => setTimeout(r, 250)); } }
const sock = new WebSocket(ws); await new Promise(r => sock.onopen = r);
let id = 0; const P = new Map();
sock.onmessage = e => { const m = JSON.parse(e.data); if (P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } };
const send = (m, p = {}, sid) => new Promise((res, rej) => { const i = ++id; const t = setTimeout(() => rej(new Error('逾時 ' + m)), 20000); P.set(i, x => { clearTimeout(t); res(x); }); sock.send(JSON.stringify({ id: i, method: m, params: p, ...(sid ? { sessionId: sid } : {}) })); });

async function shoot(url, sel, out) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Page.navigate', { url }, sessionId);
  await new Promise(r => setTimeout(r, url.startsWith('http') ? 7000 : 1500));
  const r = await send('Runtime.evaluate', { expression: `(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => /――/.test(x.textContent)); if (!e) return null; e.scrollIntoView({block:'center'}); const b = e.getBoundingClientRect(); return JSON.stringify({ x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }); })()`, returnByValue: true }, sessionId);
  const box = JSON.parse(r.result.result.value);
  const pad = 6;
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: box.x - pad, y: box.y - pad, width: box.w + 2 * pad, height: box.h + 2 * pad, scale: 4 }, captureBeyondViewport: true }, sessionId);
  await writeFile(out, Buffer.from(shot.result.data, 'base64'));
  await send('Target.closeTarget', { targetId });
  return box;
}
const dir = await mkdtemp(path.join(tmpdir(), 'gcdashpng-'));
const a = path.join(dir, 'bundle.png'), b = path.join(dir, 'origin.png');
const ba = await shoot('file://' + path.join(ROOT, 'bundles/genko-cell/examples/manifesto.html'), '.gc-dash', a);
const bb = await shoot('https://api.example.com/', '.indexIntroductionArea span', b);
const py = `
from PIL import Image
import sys
for name in sys.argv[1:]:
    im = Image.open(name).convert('L'); w, h = im.size
    # 每一列（y）是否有深色像素（< 128）；只看中央 60% 寬，避開格線
    x0, x1 = int(w*.2), int(w*.8)
    rows = [any(im.getpixel((x, y)) < 128 for x in range(x0, x1)) for y in range(h)]
    segs, gaps, cur, start = [], [], rows[0], 0
    for y in range(1, h):
        if rows[y] != cur:
            (segs if cur else gaps).append((start, y - start)); start, cur = y, rows[y]
    (segs if cur else gaps).append((start, h - start))
    inner = [g for g in gaps if g[0] > 0 and g[0] + g[1] < h]
    print(name.split('/')[-1], '影像高', h, '深色段', len(segs), [s[1] for s in segs], '內部斷口(px@4x)', [g[1] for g in inner])
`;
console.log('bundle clip', JSON.stringify(ba), '\norigin clip', JSON.stringify(bb));
console.log(execFileSync('uv', ['run', '--quiet', '--with', 'pillow', 'python', '-c', py, a, b], { encoding: 'utf8' }));
await rm(dir, { recursive: true, force: true });
sock.close(); cleanup(); process.exit(0);
